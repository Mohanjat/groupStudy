import "server-only";

import { Types } from "mongoose";

export function toSerializable(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Types.ObjectId) return value.toHexString();
  if (Array.isArray(value)) return value.map(toSerializable);
  if (typeof value !== "object") return value;

  const document = value as { toObject?: (options?: { flattenObjectIds?: boolean }) => unknown };
  const plain = typeof document.toObject === "function" ? document.toObject({ flattenObjectIds: true }) : value;
  if (Array.isArray(plain)) return plain.map(toSerializable);
  if (plain === null || typeof plain !== "object") return toSerializable(plain);
  return Object.fromEntries(
    Object.entries(plain).filter(([key]) => key !== "__v").map(([key, entry]) => [key, toSerializable(entry)]),
  );
}

export function cleanDocument<T extends Record<string, unknown>>(
  document: T,
): Omit<T, "_id" | "__v"> & { id: string } {
  const plain = toSerializable(document) as Record<string, unknown>;
  const { _id, __v: _version, ...rest } = plain;
  return { ...rest, id: String(_id ?? "") } as Omit<T, "_id" | "__v"> & { id: string };
}
