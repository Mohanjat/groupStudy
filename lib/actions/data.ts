"use server";

import { randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
import { Types } from "mongoose";
import { connectToDatabase } from "@db/db/mongodb";
import { getCurrentUser } from "@db/auth/session";
import { cleanDocument } from "@db/utils/serialize";
import { Activity, DailyCheckIn, Goal, GroupInvitation, Notification, Profile, StudyGroup, StudySession, User } from "@models/index";

async function caller() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Please sign in to continue.");
  await connectToDatabase();
  return user;
}
function idOf(value: unknown) { return String((value as { _id?: unknown; id?: unknown })._id ?? (value as { id?: unknown }).id ?? ""); }
function shape<T extends Record<string, unknown>>(doc: T | null) { return doc ? cleanDocument(doc) : null; }
function rows<T extends Record<string, unknown>>(items: T[]) { return items.map((item) => shape(item)); }
function requireId(id: string) { if (!Types.ObjectId.isValid(id)) throw new Error("Record not found."); }
function minutes(value: string) { const [hour, minute] = value.split(":").map(Number); return hour * 60 + minute; }
async function profileFor(user: { email: string; full_name: string }) {
  return Profile.findOneAndUpdate({ user_email: user.email }, { $setOnInsert: {
    user_email: user.email, full_name: user.full_name || user.email.split("@")[0], avatar_url: "", city: "", timezone: "Asia/Kolkata",
    profession: "", interests: [], career_goal: "", target_role: "", daily_target_hours: 4,
    study_days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], onboarding_complete: false,
    show_logs_to_group: true, show_goals_to_group: true, notify_group_activity: true, notify_daily_reminder: true,
    reminder_time: "20:00", notify_weekly_summary: true,
  } }, { upsert: true, new: true, setDefaultsOnInsert: true }).lean();
}
async function userGroups(email: string) { return StudyGroup.find({ member_emails: email }).sort({ updatedAt: -1 }).limit(50).lean(); }
async function notifyUser(user_email: string, title: string, message: string, type = "system", link = "") {
  if (user_email) await Notification.create({ user_email, title, message, type, link, read: false });
}

export async function getBootstrap() {
  const user = await caller();
  const [profile, groups, invites, unread] = await Promise.all([
    profileFor(user), userGroups(user.email), GroupInvitation.find({ invitee_email: user.email, status: "pending" }).sort({ createdAt: -1 }).limit(20).lean(),
    Notification.countDocuments({ user_email: user.email, read: false }),
  ]);
  return { user, profile: shape(profile), groups: rows(groups).map((group) => ({ ...group, member_count: (group?.member_emails as string[] || []).length })), invites: rows(invites), unread };
}

const profileSchema = z.object({ full_name: z.string().min(1).max(80), avatar_url: z.string().max(600).optional().default(""), city: z.string().max(80).optional().default(""), timezone: z.string().max(60).optional().default("Asia/Kolkata"), profession: z.string().max(80).optional().default(""), interests: z.array(z.string().max(40)).max(12).optional().default([]), career_goal: z.string().max(240).optional().default(""), target_role: z.string().max(120).optional().default(""), daily_target_hours: z.number().min(0.5).max(16), study_days: z.array(z.string().max(3)).max(7).optional().default([]), onboarding_complete: z.boolean().optional(), show_logs_to_group: z.boolean().optional(), show_goals_to_group: z.boolean().optional(), notify_group_activity: z.boolean().optional(), notify_daily_reminder: z.boolean().optional(), reminder_time: z.string().max(5).optional(), notify_weekly_summary: z.boolean().optional() });
export async function saveProfile(input: unknown) {
  const user = await caller(); const data = profileSchema.parse(input); await profileFor(user);
  return shape(await Profile.findOneAndUpdate({ user_email: user.email }, { $set: data }, { new: true, runValidators: true }).lean());
}

const rangeSchema = z.object({ from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) });
export async function listSessions(input: unknown) {
  const user = await caller(); const range = rangeSchema.parse(input);
  return rows(await StudySession.find({ user_email: user.email, date: { $gte: range.from, $lte: range.to } }).sort({ date: 1, start_time: 1 }).limit(500).lean());
}

const sessionSchema = z.object({ id: z.string().optional(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), start_time: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/), end_time: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/), subject: z.string().min(1).max(60), topic: z.string().max(140).optional().default(""), notes: z.string().max(2000).optional().default(""), resource_url: z.string().max(600).optional().default(""), source: z.enum(["manual", "timer"]).optional().default("manual") });
export async function saveSession(input: unknown) {
  const user = await caller(); const data = sessionSchema.parse(input); const profile = await profileFor(user);
  const duration = (minutes(data.end_time) - minutes(data.start_time) + 1440) % 1440;
  if (!duration || duration > 1440) throw new Error("That time range doesn't work. Check the start and end times.");
  const dates = [data.date, new Date(Date.parse(`${data.date}T12:00:00Z`) - 86400000).toISOString().slice(0, 10), new Date(Date.parse(`${data.date}T12:00:00Z`) + 86400000).toISOString().slice(0, 10)];
  const candidateStart = Date.parse(`${data.date}T00:00:00Z`) / 60000 + minutes(data.start_time);
  const candidateEnd = candidateStart + duration;
  const overlaps = await StudySession.find({ user_email: user.email, date: { $in: dates }, ...(data.id ? { _id: { $ne: data.id } } : {}) }).limit(300).lean();
  const conflict = overlaps.find((entry) => {
    const start = Date.parse(`${entry.date}T00:00:00Z`) / 60000 + minutes(entry.start_time);
    return candidateStart < start + entry.duration_minutes && start < candidateEnd;
  });
  if (conflict) throw new Error(`That overlaps your ${conflict.subject} session (${conflict.start_time}–${conflict.end_time}). Adjust the times.`);
  const payload = { user_email: user.email, user_name: profile?.full_name || user.full_name, user_avatar: profile?.avatar_url || "", date: data.date, start_time: data.start_time, end_time: data.end_time, duration_minutes: duration, subject: data.subject, topic: data.topic, notes: data.notes, resource_url: data.resource_url, source: data.source };
  let saved;
  if (data.id) {
    requireId(data.id);
    saved = await StudySession.findOneAndUpdate({ _id: data.id, user_email: user.email }, { $set: payload }, { new: true, runValidators: true }).lean();
    if (!saved) throw new Error("You can only edit your own sessions.");
  } else saved = await StudySession.create(payload);
  const groups = profile?.show_logs_to_group === false ? [] : await userGroups(user.email);
  for (const group of groups) {
    const groupId = idOf(group);
    await Activity.findOneAndUpdate({ ref_id: idOf(saved), group_id: groupId, type: "session" }, { $set: { actor_email: user.email, actor_name: profile?.full_name || user.full_name, actor_avatar: profile?.avatar_url || "", group_name: group.name, subject: data.subject, topic: data.topic, duration_minutes: duration, session_date: data.date, message: data.topic || data.subject }, $setOnInsert: { type: "session", ref_id: idOf(saved), group_id: groupId, reactions: [], comments: [] } }, { upsert: true, new: true });
    if (!data.id && profile?.notify_group_activity !== false) for (const recipient of (group.member_emails || []).filter((email: string) => email !== user.email).slice(0, 12)) await notifyUser(recipient, `${profile?.full_name || "A crewmate"} logged a session`, `${data.subject}${data.topic ? ` · ${data.topic}` : ""} for ${(duration / 60).toFixed(1)}h in ${group.name}`, "session", "/feed");
  }
  return { ...shape(saved as unknown as Record<string, unknown>), duration_label: `${Math.floor(duration / 60)}h ${duration % 60}m` };
}
export async function deleteSession(input: unknown) {
  const { id } = z.object({ id: z.string() }).parse(input); const user = await caller(); requireId(id);
  const deleted = await StudySession.findOneAndDelete({ _id: id, user_email: user.email });
  if (!deleted) throw new Error("You can only delete your own sessions.");
  await Activity.deleteMany({ ref_id: id }); return { ok: true };
}

export async function listGoals() { const user = await caller(); return rows(await Goal.find({ user_email: user.email }).sort({ updatedAt: -1 }).limit(100).lean()); }
const milestoneSchema = z.object({ id: z.string().max(80), title: z.string().max(140), done: z.boolean().optional().default(false), due_date: z.string().optional().default("") });
const goalSchema = z.object({ id: z.string().optional(), title: z.string().min(2).max(120), description: z.string().max(600).optional().default(""), category: z.string().max(60).optional().default(""), target_date: z.string().optional().default(""), priority: z.enum(["high", "medium", "low"]).optional().default("medium"), share_with_group: z.boolean().optional().default(false), group_id: z.string().optional().default(""), daily_target_minutes: z.number().min(0).max(1440).optional(), milestones: z.array(milestoneSchema).max(40).optional().default([]) });
export async function saveGoal(input: unknown) {
  const user = await caller(); const data = goalSchema.parse(input); const completed = data.milestones.filter((item) => item.done).length;
  const progress = data.milestones.length ? Math.round(completed / data.milestones.length * 100) : 0;
  const payload = { user_email: user.email, title: data.title, description: data.description, category: data.category, target_date: data.target_date, priority: data.priority, progress, status: progress >= 100 && data.milestones.length ? "completed" : progress ? "in_progress" : "not_started", share_with_group: data.share_with_group, group_id: data.group_id, daily_target_minutes: data.daily_target_minutes || 0, milestones: data.milestones };
  let saved;
  if (data.id) { requireId(data.id); saved = await Goal.findOneAndUpdate({ _id: data.id, user_email: user.email }, { $set: payload }, { new: true, runValidators: true }).lean(); if (!saved) throw new Error("You can only edit your own goals."); }
  else saved = await Goal.create(payload);
  if (saved.status === "completed" && saved.share_with_group) {
    const profile = await profileFor(user); const groups = await userGroups(user.email);
    await Promise.all(groups.map((group) => Activity.create({ actor_email: user.email, actor_name: profile?.full_name, actor_avatar: profile?.avatar_url || "", type: "goal_completed", group_id: idOf(group), group_name: group.name, message: `completed the goal “${saved.title}”`, ref_id: idOf(saved), reactions: [], comments: [] })));
  }
  return shape(saved as unknown as Record<string, unknown>);
}
export async function deleteGoal(input: unknown) { const { id } = z.object({ id: z.string() }).parse(input); const user = await caller(); requireId(id); const result = await Goal.findOneAndDelete({ _id: id, user_email: user.email }); if (!result) throw new Error("You can only delete your own goals."); await Activity.deleteMany({ ref_id: id }); return { ok: true }; }
export async function toggleMilestone(input: unknown) {
  const data = z.object({ goal_id: z.string(), milestone_id: z.string() }).parse(input); const user = await caller(); requireId(data.goal_id);
  const goal = await Goal.findOne({ _id: data.goal_id, user_email: user.email }); if (!goal) throw new Error("You can only update your own goals.");
  const milestone = goal.milestones.find((item) => item.id === data.milestone_id); if (!milestone) throw new Error("Milestone not found."); milestone.done = !milestone.done;
  const done = goal.milestones.filter((item) => item.done).length; goal.progress = goal.milestones.length ? Math.round(done / goal.milestones.length * 100) : goal.progress; goal.status = goal.progress >= 100 ? "completed" : goal.progress ? "in_progress" : "not_started"; await goal.save(); return shape(goal.toObject() as unknown as Record<string, unknown>);
}
export async function addMilestone(input: unknown) {
  const data = z.object({ goal_id: z.string(), title: z.string().min(1).max(140), due_date: z.string().optional().default("") }).parse(input); const user = await caller(); requireId(data.goal_id);
  const goal = await Goal.findOne({ _id: data.goal_id, user_email: user.email }); if (!goal) throw new Error("You can only update your own goals.");
  goal.milestones.push({ id: randomUUID(), title: data.title, done: false, due_date: data.due_date }); goal.status = goal.progress ? "in_progress" : "not_started"; await goal.save(); return shape(goal.toObject() as unknown as Record<string, unknown>);
}

export async function listNotifications() { const user = await caller(); return rows(await Notification.find({ user_email: user.email }).sort({ createdAt: -1 }).limit(60).lean()); }
export async function markNotificationsRead(input: unknown = {}) { const data = z.object({ id: z.string().optional() }).parse(input); const user = await caller(); if (data.id) { requireId(data.id); await Notification.updateOne({ _id: data.id, user_email: user.email }, { $set: { read: true } }); } else await Notification.updateMany({ user_email: user.email, read: false }, { $set: { read: true } }); return { ok: true }; }
export async function getCheckIn(input: unknown) { const { date } = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(input); const user = await caller(); return shape(await DailyCheckIn.findOne({ user_email: user.email, date }).lean()); }
export async function saveCheckIn(input: unknown) {
  const data = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), intention: z.string().max(300).optional().default(""), reflection: z.string().max(600).optional().default(""), mood: z.enum(["great", "focused", "okay", "tired", "rough"]).optional() }).parse(input);
  const user = await caller();
  const { date, ...checkin } = data;
  return shape(await DailyCheckIn.findOneAndUpdate(
    { user_email: user.email, date },
    { $set: checkin, $setOnInsert: { user_email: user.email, date } },
    { upsert: true, new: true, runValidators: true },
  ).lean());
}
export async function deleteAccount() {
  const user = await caller(); const groups = await userGroups(user.email);
  for (const group of groups) {
    const emails = group.member_emails.filter((email: string) => email !== user.email); const members = group.members.filter((member) => member.email !== user.email);
    if (!emails.length) { await Promise.all([Activity.deleteMany({ group_id: idOf(group) }), GroupInvitation.deleteMany({ group_id: idOf(group) }), StudyGroup.deleteOne({ _id: group._id })]); }
    else await StudyGroup.updateOne({ _id: group._id }, { $set: { member_emails: emails, members, ...(group.owner_email === user.email ? { owner_email: emails[0], owner_name: members.find((member) => member.email === emails[0])?.name || emails[0] } : {}) } });
  }
  await Promise.all([StudySession.deleteMany({ user_email: user.email }), Goal.deleteMany({ user_email: user.email }), DailyCheckIn.deleteMany({ user_email: user.email }), Notification.deleteMany({ user_email: user.email }), Activity.deleteMany({ actor_email: user.email }), GroupInvitation.deleteMany({ invitee_email: user.email }), Profile.deleteMany({ user_email: user.email }), User.deleteOne({ _id: user.id })]);
  return { ok: true };
}
