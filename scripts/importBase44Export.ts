import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import mongoose, { Types } from "mongoose";
import { connectToDatabase } from "../lib/db/mongodb";
import { Activity, DailyCheckIn, Goal, GroupInvitation, Notification, Profile, StudyGroup, StudySession, User } from "../models/index";

const entities = [
  ["User", User], ["Profile", Profile], ["StudyGroup", StudyGroup], ["StudySession", StudySession], ["GroupInvitation", GroupInvitation],
  ["Goal", Goal], ["DailyCheckIn", DailyCheckIn], ["Notification", Notification], ["Activity", Activity],
] as const;
type ExportRecord = Record<string, unknown> & { id?: string; _id?: string; created_date?: string; updated_date?: string };
function extract(payload: unknown): ExportRecord[] {
  if (Array.isArray(payload)) return payload as ExportRecord[];
  if (payload && typeof payload === "object") {
    const object = payload as { items?: unknown; data?: unknown; records?: unknown };
    for (const value of [object.items, object.records, object.data]) if (Array.isArray(value)) return value as ExportRecord[];
  }
  throw new Error("Each export file must contain an array or an object with items, records, or data.");
}
function stableId(entity: string, legacyId: string) {
  if (Types.ObjectId.isValid(legacyId)) return new Types.ObjectId(legacyId);
  return new Types.ObjectId(createHash("sha256").update(`${entity}:${legacyId}`).digest("hex").slice(0, 24));
}

const directory = process.argv[2];
if (!directory) throw new Error("Usage: npm run db:import-base44 -- <directory-with-entity-json-files>");
const inputDir = resolve(directory);
const records = new Map<string, ExportRecord[]>(); const idMap = new Map<string, string>();
for (const [name] of entities) {
  try {
    const parsed = extract(JSON.parse(await readFile(resolve(inputDir, `${name}.json`), "utf8")));
    records.set(name, parsed);
    for (const record of parsed) {
      const legacyId = String(record.id || record._id || "");
      if (legacyId) idMap.set(legacyId, stableId(name, legacyId).toString());
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") records.set(name, []);
    else throw error;
  }
}

await connectToDatabase();
let total = 0;
for (const [name, model] of entities) {
  const source = records.get(name) || [];
  if (!source.length) continue;
    const operations = await Promise.all(source.filter((record) => name !== "User" || typeof record.email === "string").map(async (record) => {
    const legacyId = String(record.id || record._id || "");
    const document: Record<string, unknown> = { ...record, _id: legacyId ? stableId(name, legacyId) : new Types.ObjectId() };
    delete document.id; delete document.__v; delete document.created_by_id; delete document.created_date; delete document.updated_date;
      if (name === "User") {
        document.email = String(record.email).toLowerCase();
        document.role = record.role === "admin" ? "admin" : "user";
        document.password_hash = await bcrypt.hash(randomBytes(48).toString("hex"), 12);
        document.password_setup_required = true;
        document.email_verified = false;
      }
    if (document.group_id && idMap.has(String(document.group_id))) document.group_id = idMap.get(String(document.group_id));
    if (document.ref_id && idMap.has(String(document.ref_id))) document.ref_id = idMap.get(String(document.ref_id));
    if (record.created_date) document.createdAt = new Date(record.created_date);
    if (record.updated_date) document.updatedAt = new Date(record.updated_date);
    return { replaceOne: { filter: { _id: document._id }, replacement: document, upsert: true } };
    }));
    if (name === "User" && source.length !== operations.length) console.log(`Skipped ${source.length - operations.length} user rows without email; they cannot be used as app login accounts.`);
    if (!operations.length) continue;
    const result = await model.collection.bulkWrite(operations as never[], { ordered: false });
  total += result.upsertedCount + result.modifiedCount;
  console.log(`${name}: ${result.upsertedCount} inserted, ${result.modifiedCount} updated`);
}
console.log(`Imported ${total} entity documents. Exported users were imported without passwords; they must request a password reset before signing in. Base44-only sessions are not migrated.`);
await mongoose.disconnect();
