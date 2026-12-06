"use server";

import { randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
import { Types } from "mongoose";
import { connectToDatabase } from "@db/db/mongodb";
import { getCurrentUser } from "@db/auth/session";
import { cleanDocument, toSerializable } from "@db/utils/serialize";
import { sendEmail } from "@db/auth/email";
import { Activity, DailyCheckIn, Goal, GroupInvitation, Notification, Profile, StudyGroup, StudySession } from "@models/index";

async function caller() { const user = await getCurrentUser(); if (!user) throw new Error("Please sign in to continue."); await connectToDatabase(); return user; }
function id(value: { _id?: unknown }) { return String(value._id || ""); }
const clean = cleanDocument;
function validId(value: string) { if (!Types.ObjectId.isValid(value)) throw new Error("Group not found."); }
async function membership(userEmail: string, groupId: string) {
  validId(groupId);
  const group = await StudyGroup.findById(groupId).lean();
  if (!group) throw new Error("Group not found.");
  if (!group.member_emails.includes(userEmail)) throw new Error("You are not a member of this group.");
  return group;
}
async function profile(email: string) { return Profile.findOne({ user_email: email }).lean(); }
async function notice(user_email: string, title: string, message: string, link: string) { await Notification.create({ user_email, title, message, type: "group", link, read: false }); }

export async function getGroupsOverview() {
  const user = await caller();
  const [groups, invites] = await Promise.all([StudyGroup.find({ member_emails: user.email }).sort({ updatedAt: -1 }).lean(), GroupInvitation.find({ invitee_email: user.email, status: "pending" }).sort({ createdAt: -1 }).limit(30).lean()]);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  const week = new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10);
  const output = await Promise.all(groups.map(async (group) => {
    const [sessions, goals] = await Promise.all([StudySession.find({ user_email: { $in: group.member_emails }, date: { $gte: week, $lte: today } }).select("user_email date duration_minutes").lean(), Goal.find({ user_email: { $in: group.member_emails }, status: "completed" }).select("user_email").lean()]);
    const total = sessions.reduce((sum, item) => sum + item.duration_minutes, 0);
    return { ...clean(group as unknown as Record<string, unknown>), members: toSerializable(group.members.slice(0, 8)), member_count: group.member_emails.length, today: sessions.filter((item) => item.date === today).reduce((sum, item) => sum + item.duration_minutes, 0), week: total, studied_today: new Set(sessions.filter((item) => item.date === today).map((item) => item.user_email)).size, completed_goals: goals.length };
  }));
  return { groups: output, invites: invites.map((item) => clean(item as unknown as Record<string, unknown>)) };
}

export async function createGroup(input: unknown) {
  const user = await caller(); const data = z.object({ name: z.string().trim().min(2).max(60), description: z.string().max(300).optional().default("") }).parse(input);
  const p = await profile(user.email); const code = randomBytes(5).toString("hex").toUpperCase(); const joined = new Date().toISOString();
  const group = await StudyGroup.create({ ...data, invite_code: code, owner_email: user.email, owner_name: p?.full_name || user.full_name, member_emails: [user.email], members: [{ email: user.email, name: p?.full_name || user.full_name, avatar_url: p?.avatar_url || "", joined_date: joined }], announcements: [] });
  await Activity.create({ actor_email: user.email, actor_name: p?.full_name || user.full_name, actor_avatar: p?.avatar_url || "", type: "joined", group_id: id(group), group_name: group.name, message: "started this crew", reactions: [], comments: [] }).catch(() => undefined);
  return clean(group.toObject() as unknown as Record<string, unknown>);
}

export async function joinGroup(input: unknown) {
  const user = await caller(); const { code } = z.object({ code: z.string().trim().min(4).max(20) }).parse(input);
  const group = await StudyGroup.findOne({ invite_code: code.toUpperCase() }); if (!group) throw new Error("That invite code was not found.");
  if (group.member_emails.includes(user.email)) return { already: true, group_id: id(group) };
  if (group.member_emails.length >= 100) throw new Error("This crew is full.");
  const p = await profile(user.email); const name = p?.full_name || user.full_name || user.email.split("@")[0];
  group.member_emails.push(user.email); group.members.push({ email: user.email, name, avatar_url: p?.avatar_url || "", joined_date: new Date().toISOString() }); await group.save();
  await Activity.create({ actor_email: user.email, actor_name: name, actor_avatar: p?.avatar_url || "", type: "joined", group_id: id(group), group_name: group.name, message: "joined the crew", reactions: [], comments: [] }).catch(() => undefined);
  await Promise.all(group.member_emails.filter((value) => value !== user.email).map((email) => notice(email, `${name} joined ${group.name}`, "Say hello to your new crewmate.", "/groups").catch(() => undefined)));
  return { already: false, group_id: id(group) };
}

export async function inviteMember(input: unknown) {
  const user = await caller(); const data = z.object({ group_id: z.string(), email: z.string().email().transform((v) => v.toLowerCase()) }).parse(input); const group = await membership(user.email, data.group_id);
  if (group.member_emails.includes(data.email)) throw new Error("That person is already in this crew.");
  const p = await profile(user.email);
  await GroupInvitation.findOneAndUpdate({ group_id: data.group_id, invitee_email: data.email, status: "pending" }, { $set: { group_name: group.name, inviter_email: user.email, inviter_name: p?.full_name || user.full_name }, $setOnInsert: { group_id: data.group_id, invitee_email: data.email, status: "pending" } }, { upsert: true, new: true });
  await notice(data.email, `Invitation to ${group.name}`, `${p?.full_name || user.full_name} invited you to join a study crew.`, "/groups");
  let emailSent = false;
  const origin = process.env.NEXTAUTH_URL;
  if (origin) {
    const inviteUrl = new URL("/login", origin);
    inviteUrl.searchParams.set("returnTo", "/groups");
    try {
      await sendEmail(
        data.email,
        `You're invited to join ${group.name} on FocusCrew`,
        `${p?.full_name || user.full_name} invited you to join the "${group.name}" study crew.\n\nSign in or create an account using this email address, then open your Crews page to accept the invitation:\n${inviteUrl.toString()}`,
      );
      emailSent = true;
    } catch {
      // The in-app invite is saved; report delivery separately so the UI does not imply an email was sent.
    }
  }
  return { ok: true, emailSent };
}

export async function respondInvitation(input: unknown) {
  const user = await caller(); const data = z.object({ invitation_id: z.string(), accept: z.boolean() }).parse(input); validId(data.invitation_id);
  const invite = await GroupInvitation.findOne({ _id: data.invitation_id, invitee_email: user.email, status: { $in: ["pending", "accepted"] } }); if (!invite) throw new Error("Invitation not found.");
  const group = await StudyGroup.findById(invite.group_id); if (!group) { await invite.deleteOne(); throw new Error("The crew no longer exists."); }
  if (invite.status === "accepted" && data.accept && group.member_emails.includes(user.email)) return { ok: true, alreadyAccepted: true };
  if (invite.status !== "pending") throw new Error("This invitation has already been declined.");
  let joined = false;
  if (data.accept && !group.member_emails.includes(user.email)) {
    const p = await profile(user.email); const name = p?.full_name || user.full_name;
    group.member_emails.push(user.email); group.members.push({ email: user.email, name, avatar_url: p?.avatar_url || "", joined_date: new Date().toISOString() }); await group.save();
    joined = true;
  }
  invite.status = data.accept ? "accepted" : "declined";
  await invite.save();
  if (joined) {
    const p = await profile(user.email);
    await Activity.create({ actor_email: user.email, actor_name: p?.full_name || user.full_name, actor_avatar: p?.avatar_url || "", type: "joined", group_id: id(group), group_name: group.name, message: "joined the crew", reactions: [], comments: [] }).catch(() => undefined);
  }
  return { ok: true };
}

export async function notifyFocusStart(input: unknown) {
  const user = await caller();
  const { subject } = z.object({ subject: z.string().trim().min(1).max(60) }).parse(input);
  const groups = await StudyGroup.find({ member_emails: user.email }).select("name member_emails").lean();
  if (!groups.length) return { notified: 0 };

  const recipients = [...new Set(groups.flatMap((group) => group.member_emails).filter((email) => email !== user.email))];
  if (!recipients.length) return { notified: 0 };
  const profiles = await Profile.find({ user_email: { $in: recipients } }).select("user_email notify_group_activity").lean();
  const optedOut = new Set(profiles.filter((item) => item.notify_group_activity === false).map((item) => item.user_email));
  const notifications = groups.flatMap((group) => {
    const groupId = id(group);
    return group.member_emails.filter((email) => email !== user.email && !optedOut.has(email)).map((email) => ({
      user_email: email,
      title: "A crew member started studying",
      message: `${user.full_name || user.email} started a ${subject} focus session in ${group.name}. Join them and start studying too.`,
      type: "session" as const,
      link: `/groups/${groupId}`,
      read: false,
    }));
  });
  if (notifications.length) await Notification.insertMany(notifications);
  return { notified: notifications.length };
}

export async function getCrewMemberProfile(input: unknown) {
  const user = await caller();
  const data = z.object({ group_id: z.string(), email: z.string().email().transform((value) => value.toLowerCase()), page: z.number().int().min(0).max(10000).default(0) }).parse(input);
  const group = await membership(user.email, data.group_id);
  if (!group.member_emails.includes(data.email)) throw new Error("That person is not a member of this crew.");

  const memberProfile = await profile(data.email);
  const snapshot = group.members.find((member) => member.email === data.email);
  const canViewHistory = data.email === user.email || memberProfile?.show_logs_to_group !== false;
  const [sessions, goals, sessionsSummary] = await Promise.all([
    canViewHistory ? StudySession.find({ user_email: data.email }).sort({ date: -1, start_time: -1 }).skip(data.page * 100).limit(100).select("date start_time duration_minutes subject topic").lean() : [],
    memberProfile?.show_goals_to_group === false ? [] : Goal.find({
      user_email: data.email,
      share_with_group: true,
      $or: [{ group_id: "" }, { group_id: data.group_id }, { group_id: { $exists: false } }],
    }).sort({ updatedAt: -1 }).limit(50).select("title description category target_date priority status progress group_id").lean(),
    canViewHistory ? StudySession.aggregate([
      { $match: { user_email: data.email } },
      { $group: { _id: null, total_minutes: { $sum: "$duration_minutes" }, session_count: { $sum: 1 }, dates: { $addToSet: "$date" } } },
    ]) : [],
  ]);
  const summary = sessionsSummary[0];
  return {
    group: { id: data.group_id, name: group.name },
    member: {
      email: data.email,
      full_name: memberProfile?.full_name || snapshot?.name || data.email.split("@")[0],
      avatar_url: memberProfile?.avatar_url || snapshot?.avatar_url || "",
      city: memberProfile?.city || "",
      timezone: memberProfile?.timezone || "Asia/Kolkata",
      profession: memberProfile?.profession || "",
      interests: memberProfile?.interests || [],
      career_goal: memberProfile?.career_goal || "",
      target_role: memberProfile?.target_role || "",
      daily_target_hours: memberProfile?.daily_target_hours || 4,
      study_days: memberProfile?.study_days || [],
    },
    canViewHistory,
    hasMoreSessions: canViewHistory && sessions.length === 100,
    stats: canViewHistory ? {
      total_minutes: summary?.total_minutes || 0,
      session_count: summary?.session_count || 0,
      active_days: summary?.dates?.length || 0,
    } : null,
    sessions: sessions.map((session) => ({
      date: session.date,
      start_time: session.start_time,
      duration_minutes: session.duration_minutes,
      subject: session.subject,
      topic: session.topic,
    })),
    goals: goals.map((goal) => ({
      title: goal.title,
      description: goal.description,
      category: goal.category,
      target_date: goal.target_date,
      priority: goal.priority,
      status: goal.status,
      progress: goal.progress,
    })),
  };
}

export async function getGroupDetail(input: unknown) {
  const user = await caller(); const { group_id } = z.object({ group_id: z.string() }).parse(input); const group = await membership(user.email, group_id);
  const [activities, sessions, goals, profiles] = await Promise.all([Activity.find({ group_id }).sort({ createdAt: -1 }).limit(60).lean(), StudySession.find({ user_email: { $in: group.member_emails } }).sort({ date: -1 }).limit(5000).lean(), Goal.find({ user_email: { $in: group.member_emails }, share_with_group: true }).sort({ updatedAt: -1 }).limit(100).lean(), Profile.find({ user_email: { $in: group.member_emails } }).lean()]);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()); const weekStart = new Date(Date.parse(`${today}T12:00:00Z`) - 6 * 86400000).toISOString().slice(0, 10);
  const statsFor = (email: string) => {
    const own = sessions.filter((item) => item.user_email === email); const p = profiles.find((item) => item.user_email === email);
    const dates = new Set(own.map((item) => item.date)); let streak = 0; let cursor = today;
    while (dates.has(cursor) && streak < 500) { streak++; cursor = new Date(Date.parse(`${cursor}T12:00:00Z`) - 86400000).toISOString().slice(0, 10); }
    const day = own.filter((item) => item.date === today).reduce((sum, item) => sum + item.duration_minutes, 0);
    const week = own.filter((item) => item.date >= weekStart && item.date <= today).reduce((sum, item) => sum + item.duration_minutes, 0);
    return { email, name: p?.full_name || email.split("@")[0], avatar_url: p?.avatar_url || "", today: day, week, total: own.reduce((sum, item) => sum + item.duration_minutes, 0), streak, goals_done: goals.filter((goal) => goal.user_email === email && goal.status === "completed").length };
  };
  const members = group.member_emails.map(statsFor); const ranked = [...members].sort((a, b) => b.week - a.week).slice(0, 5).map((member, index) => ({ ...member, rank: index + 1, isMe: member.email === user.email }));
  const sharedGoals = goals.filter((goal) => !goal.group_id || goal.group_id === group_id).map((goal) => ({ ...clean(goal as unknown as Record<string, unknown>), owner: profiles.find((p) => p.user_email === goal.user_email)?.full_name || goal.user_email.split("@")[0] }));
  return { group: clean(group as unknown as Record<string, unknown>), isOwner: group.owner_email === user.email, stats: { member_count: members.length, studied_today: members.filter((m) => m.today > 0).length, today: members.reduce((sum, m) => sum + m.today, 0), week: members.reduce((sum, m) => sum + m.week, 0), total: members.reduce((sum, m) => sum + m.total, 0) }, activities: activities.map((item) => ({ ...clean(item as unknown as Record<string, unknown>), isMine: item.actor_email === user.email })), sharedGoals, leaderboard: ranked, members };
}
export async function getFeed(input: unknown = {}) {
  const user = await caller(); const data = z.object({ group_id: z.string().optional().default("") }).parse(input); const groupFilter = data.group_id ? [await membership(user.email, data.group_id)] : await StudyGroup.find({ member_emails: user.email }).lean();
  const activities = await Activity.find({ group_id: { $in: groupFilter.map((g) => id(g)) } }).sort({ createdAt: -1 }).limit(100).lean();
  return { activities: activities.map((item) => ({ ...clean(item as unknown as Record<string, unknown>), isMine: item.actor_email === user.email })), groups: groupFilter.map((group) => ({ id: id(group), name: group.name })) };
}
export async function getLeaderboard(input: unknown) {
  const user = await caller(); const { group_id, period = "week" } = z.object({ group_id: z.string().optional(), period: z.enum(["week", "month", "streak", "goals"]).optional() }).parse(input);
  const groups = group_id ? [await membership(user.email, group_id)] : await StudyGroup.find({ member_emails: user.email }).lean();
  const group = groups[0]; if (!group) return { entries: [], groups: [] };
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()); const start = period === "month" ? new Date(Date.parse(`${today}T12:00:00Z`) - 30 * 86400000).toISOString().slice(0, 10) : new Date(Date.parse(`${today}T12:00:00Z`) - 6 * 86400000).toISOString().slice(0, 10);
  const [sessions, profiles, goals] = await Promise.all([StudySession.find({ user_email: { $in: group.member_emails } }).lean(), Profile.find({ user_email: { $in: group.member_emails } }).lean(), Goal.find({ user_email: { $in: group.member_emails }, status: "completed" }).lean()]);
  const byEmail = new Map<string, number>(); const sessionsByEmail = new Map<string, typeof sessions>();
  for (const session of sessions) { byEmail.set(session.user_email, (byEmail.get(session.user_email) || 0) + (period === "streak" || period === "goals" || session.date >= start ? session.duration_minutes : 0)); sessionsByEmail.set(session.user_email, [...(sessionsByEmail.get(session.user_email) || []), session]); }
  const profileMap = new Map(profiles.map((item) => [item.user_email, item]));
  const entries = group.member_emails.map((email) => {
    const own = sessionsByEmail.get(email) || []; const dates = new Set(own.map((item) => item.date)); let streak = 0; let cursor = today;
    while (dates.has(cursor) && streak < 500) { streak++; cursor = new Date(Date.parse(`${cursor}T12:00:00Z`) - 86400000).toISOString().slice(0, 10); }
    return { email, name: profileMap.get(email)?.full_name || email.split("@")[0], avatar_url: profileMap.get(email)?.avatar_url || "", target_minutes: Math.round((profileMap.get(email)?.daily_target_hours || 4) * 60), total: own.reduce((sum, item) => sum + item.duration_minutes, 0), week: own.filter((item) => item.date >= new Date(Date.parse(`${today}T12:00:00Z`) - 6 * 86400000).toISOString().slice(0, 10)).reduce((sum, item) => sum + item.duration_minutes, 0), month: own.filter((item) => item.date >= new Date(Date.parse(`${today}T12:00:00Z`) - 30 * 86400000).toISOString().slice(0, 10)).reduce((sum, item) => sum + item.duration_minutes, 0), streak, goals_done: goals.filter((goal) => goal.user_email === email).length, isMe: email === user.email };
  }).sort((a, b) => period === "streak" ? b.streak - a.streak : period === "goals" ? b.goals_done - a.goals_done : period === "month" ? b.month - a.month : b.week - a.week).map((entry, index) => ({ ...entry, rank: index + 1 }));
  return { rows: entries, groups: groups.map((g) => ({ id: id(g), name: g.name })) };
}

export async function postAnnouncement(input: unknown) {
  const user = await caller(); const data = z.object({ group_id: z.string(), content: z.string().trim().min(1).max(500) }).parse(input); const group = await membership(user.email, data.group_id);
  if (group.owner_email !== user.email) throw new Error("Only the crew owner can post announcements.");
  const p = await profile(user.email); const announcement = { id: randomUUID(), author_name: p?.full_name || user.full_name, content: data.content, created_date: new Date().toISOString() };
  await StudyGroup.updateOne({ _id: data.group_id }, { $push: { announcements: { $each: [announcement], $position: 0, $slice: 30 } } });
  await Activity.create({ actor_email: user.email, actor_name: announcement.author_name, actor_avatar: p?.avatar_url || "", type: "announcement", group_id: data.group_id, group_name: group.name, message: data.content, reactions: [], comments: [] });
  return { ok: true };
}
export async function leaveGroup(input: unknown) {
  const user = await caller(); const { group_id } = z.object({ group_id: z.string() }).parse(input); const group = await membership(user.email, group_id);
  const emails = group.member_emails.filter((email) => email !== user.email); const members = group.members.filter((member) => member.email !== user.email);
  if (!emails.length) { await Promise.all([Activity.deleteMany({ group_id }), GroupInvitation.deleteMany({ group_id }), StudyGroup.deleteOne({ _id: group_id })]); return { ok: true }; }
  const patch = { member_emails: emails, members, ...(group.owner_email === user.email ? { owner_email: emails[0], owner_name: members.find((member) => member.email === emails[0])?.name || emails[0] } : {}) };
  await StudyGroup.updateOne({ _id: group_id }, { $set: patch }); await GroupInvitation.deleteMany({ group_id, invitee_email: user.email }); return { ok: true };
}
export async function removeMember(input: unknown) {
  const user = await caller(); const data = z.object({ group_id: z.string(), email: z.string().email() }).parse(input); const group = await membership(user.email, data.group_id);
  if (group.owner_email !== user.email) throw new Error("Only the crew owner can remove members."); if (data.email === user.email) throw new Error("Use leave crew to remove yourself.");
  await StudyGroup.updateOne({ _id: data.group_id }, { $pull: { member_emails: data.email, members: { email: data.email } } }); return { ok: true };
}
export async function addReaction(input: unknown) {
  const user = await caller(); const data = z.object({ activity_id: z.string(), emoji: z.string().min(1).max(16) }).parse(input); validId(data.activity_id);
  const activity = await Activity.findById(data.activity_id); if (!activity) throw new Error("Activity not found."); await membership(user.email, activity.group_id);
  const p = await profile(user.email); const existing = activity.reactions.find((item) => item.user_email === user.email);
  if (existing?.emoji === data.emoji) {
    const index = activity.reactions.findIndex((item) => item.user_email === user.email);
    if (index >= 0) activity.reactions.splice(index, 1);
  }
  else if (existing) existing.emoji = data.emoji;
  else activity.reactions.push({ emoji: data.emoji, user_email: user.email, user_name: p?.full_name || user.full_name });
  await activity.save(); return clean(activity.toObject() as unknown as Record<string, unknown>);
}
export async function addComment(input: unknown) {
  const user = await caller(); const data = z.object({ activity_id: z.string(), content: z.string().trim().min(1).max(500) }).parse(input); validId(data.activity_id);
  const activity = await Activity.findById(data.activity_id); if (!activity) throw new Error("Activity not found."); await membership(user.email, activity.group_id);
  const p = await profile(user.email); activity.comments.push({ id: randomUUID(), author_email: user.email, author_name: p?.full_name || user.full_name, content: data.content, created_date: new Date().toISOString() }); await activity.save();
  if (activity.actor_email !== user.email) await notice(activity.actor_email, `${p?.full_name || user.full_name} commented on your activity`, data.content, "/feed");
  return clean(activity.toObject() as unknown as Record<string, unknown>);
}
