"use server";

import { z } from "zod";
import { addDays, computeStreak, daysBetween, startOfWeekKey, sumMinutes, todayKey } from "@/lib/study";
import { connectToDatabase } from "@db/db/mongodb";
import { getCurrentUser } from "@db/auth/session";
import { cleanDocument } from "@db/utils/serialize";
import { Activity, DailyCheckIn, Goal, Notification, Profile, StudyGroup, StudySession } from "@models/index";

async function context() {
  const user = await getCurrentUser(); if (!user) throw new Error("Please sign in to continue."); await connectToDatabase();
  const profile = await Profile.findOneAndUpdate(
    { user_email: user.email },
    { $setOnInsert: { full_name: user.full_name, timezone: "Asia/Kolkata", daily_target_hours: 4 } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).lean();
  if (!profile) throw new Error("Could not load your profile.");
  return { user, profile };
}
const plain = cleanDocument;

export async function getDashboard() {
  const { user, profile } = await context(); const today = todayKey(profile.timezone || "Asia/Kolkata"); const weekStart = startOfWeekKey(today); const horizon = addDays(today, -120);
  const [sessions, goals, groups, checkin, unread] = await Promise.all([
    StudySession.find({ user_email: user.email, date: { $gte: horizon } }).sort({ date: 1 }).limit(2000).lean(),
    Goal.find({ user_email: user.email }).sort({ updatedAt: -1 }).limit(60).lean(),
    StudyGroup.find({ member_emails: user.email }).sort({ updatedAt: -1 }).limit(50).lean(),
    DailyCheckIn.findOne({ user_email: user.email, date: today }).lean(), Notification.countDocuments({ user_email: user.email, read: false }),
  ]);
  const todaySessions = sessions.filter((item) => item.date === today).sort((a, b) => a.start_time.localeCompare(b.start_time));
  const weekSessions = sessions.filter((item) => item.date >= weekStart && item.date <= today);
  const todayMinutes = sumMinutes(todaySessions); const weekMinutes = sumMinutes(weekSessions); const targetMinutes = Math.round((Number(profile.daily_target_hours) || 4) * 60);
  const streak = computeStreak(new Set(sessions.map((item) => item.date)), today); const activeDays = new Set(sessions.filter((item) => item.duration_minutes > 0).map((item) => item.date));
  let feed: Record<string, unknown>[] = []; let leaderboard: Record<string, unknown>[] = []; let groupSummary = null;
  if (groups.length) {
    const first = groups[0];
    const [activities, groupSessions, memberGoals, memberProfiles] = await Promise.all([
      Activity.find({ group_id: { $in: groups.map((item) => String(item._id)) } }).sort({ createdAt: -1 }).limit(6).lean(),
      StudySession.find({ user_email: { $in: first.member_emails }, date: { $gte: addDays(today, -30), $lte: today } }).lean(),
      Goal.find({ user_email: { $in: first.member_emails } }).lean(), Profile.find({ user_email: { $in: first.member_emails } }).lean(),
    ]);
    feed = activities.map((item) => ({ ...plain(item as unknown as Record<string, unknown>), isMine: item.actor_email === user.email }));
    const stats = first.member_emails.map((email) => {
      const matching = groupSessions.filter((item) => item.user_email === email); const p = memberProfiles.find((item) => item.user_email === email);
      const week = matching.filter((item) => item.date >= addDays(today, -6)).reduce((sum, item) => sum + item.duration_minutes, 0);
      const day = matching.filter((item) => item.date === today).reduce((sum, item) => sum + item.duration_minutes, 0);
      return { email, name: p?.full_name || email.split("@")[0], avatar_url: p?.avatar_url || "", today: day, week, total: matching.reduce((sum, item) => sum + item.duration_minutes, 0), goals_done: memberGoals.filter((goal) => goal.user_email === email && goal.status === "completed").length, dates: new Set(matching.map((item) => item.date)) };
    });
    leaderboard = [...stats].sort((a, b) => b.week - a.week).slice(0, 5).map((entry, index) => ({ ...entry, dates: undefined, rank: index + 1, isMe: entry.email === user.email }));
    groupSummary = { id: String(first._id), name: first.name, member_count: first.member_emails.length, today: stats.reduce((sum, item) => sum + item.today, 0), week: stats.reduce((sum, item) => sum + item.week, 0), studied_today: stats.filter((item) => item.today > 0).length };
  }
  const totalMinutes = sumMinutes(sessions); const last30 = sessions.filter((item) => item.date >= addDays(today, -29)); const activeLast30 = new Set(last30.map((item) => item.date)).size;
  const achievements = [
    { id: "first10", label: "First 10 hours", earned: totalMinutes >= 600, hint: "Log 10 hours total" },
    { id: "streak7", label: "7-day streak", earned: streak >= 7, hint: "Study 7 days in a row" },
    { id: "fifty", label: "50-hour club", earned: totalMinutes >= 3000, hint: "Log 50 hours total" },
    { id: "consistency", label: "Consistency champion", earned: activeLast30 >= 20, hint: "Study 20 of the last 30 days" },
    { id: "goal_crusher", label: "Goal crusher", earned: goals.some((goal) => goal.status === "completed"), hint: "Complete a goal" },
  ];
  return { today, weekStart, profile: plain(profile as unknown as Record<string, unknown>), todaySessions: todaySessions.map((item) => plain(item as unknown as Record<string, unknown>)), todayMinutes, weekMinutes, weekSessionsCount: weekSessions.length, targetMinutes, weekTarget: targetMinutes * 6, streak, activeDays: activeDays.size, goals: goals.filter((item) => item.status !== "completed").slice(0, 4).map((item) => plain(item as unknown as Record<string, unknown>)), goalsCompleted: goals.filter((item) => item.status === "completed").length, goalsTotal: goals.length, feed, leaderboard, groupSummary, achievements, checkin: checkin ? plain(checkin as unknown as Record<string, unknown>) : null, unread, groups: groups.map((item) => ({ id: String(item._id), name: item.name, invite_code: item.invite_code })) };
}

export async function getAnalytics(input: unknown) {
  const { from, to, label = "" } = z.object({ from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), label: z.string().optional() }).parse(input);
  const span = daysBetween(from, to); if (span > 400 || span < 1) throw new Error("Choose a date range of 1 to 400 days.");
  const { user, profile } = await context(); const prevTo = addDays(from, -1); const prevFrom = addDays(prevTo, -(span - 1));
  const [sessions, goals] = await Promise.all([StudySession.find({ user_email: user.email, date: { $gte: prevFrom, $lte: to } }).sort({ date: 1 }).limit(3000).lean(), Goal.find({ user_email: user.email }).limit(200).lean()]);
  const inRange = sessions.filter((item) => item.date >= from && item.date <= to); const previous = sessions.filter((item) => item.date >= prevFrom && item.date <= prevTo);
  const target = Math.round((Number(profile.daily_target_hours) || 4) * 60); const keys: string[] = [];
  for (let cursor = from; cursor <= to && keys.length < 400; cursor = addDays(cursor, 1)) keys.push(cursor);
  const byDate = new Map<string, number>(); const subjects = new Map<string, number>();
  for (const item of inRange) { byDate.set(item.date, (byDate.get(item.date) || 0) + item.duration_minutes); subjects.set(item.subject, (subjects.get(item.subject) || 0) + item.duration_minutes); }
  const daily = keys.map((key) => ({ key, minutes: byDate.get(key) || 0, target })); const totalMinutes = sumMinutes(inRange);
  const bestDay = daily.reduce((best, value) => value.minutes > best.minutes ? value : best, { key: from, minutes: 0 });
  const weekMap = new Map<string, number>(); for (const value of daily) { const week = startOfWeekKey(value.key); weekMap.set(week, (weekMap.get(week) || 0) + value.minutes); }
  return { range: { from, to, label, days: keys.length }, target, totals: { minutes: totalMinutes, sessions: inRange.length, active_days: daily.filter((item) => item.minutes > 0).length, avg_per_day: Math.round(totalMinutes / keys.length), best_day: bestDay, completion_rate: Math.round(daily.filter((item) => item.minutes >= target).length / keys.length * 100), streak: computeStreak(new Set(sessions.map((item) => item.date)), todayKey(profile.timezone || "Asia/Kolkata")) }, previous: { minutes: sumMinutes(previous), sessions: previous.length }, daily, subjects: [...subjects].map(([subject, minutes]) => ({ subject, minutes })).sort((a, b) => b.minutes - a.minutes), weekly: [...weekMap].map(([key, minutes]) => ({ key, minutes })).sort((a, b) => a.key.localeCompare(b.key)), goals: { total: goals.length, completed: goals.filter((item) => item.status === "completed").length, in_progress: goals.filter((item) => item.status === "in_progress").length, not_started: goals.filter((item) => item.status === "not_started").length } };
}
