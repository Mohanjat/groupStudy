import mongoose, { Schema, type InferSchemaType } from "mongoose";

const options = { timestamps: true, versionKey: false } as const;
const modelFor = <T extends mongoose.Schema>(name: string, schema: T) =>
  (mongoose.models[name] as mongoose.Model<InferSchemaType<T>> | undefined) ??
  mongoose.model<InferSchemaType<T>>(name, schema);

const UserSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  full_name: { type: String, default: "", maxlength: 80 }, password_hash: { type: String, required: true, select: false }, password_setup_required: { type: Boolean, default: false }, session_version: { type: Number, default: 0 }, login_attempts: { type: Number, default: 0 }, login_locked_until: Date,
  email_verified: { type: Boolean, default: false }, role: { type: String, enum: ["admin", "user"], default: "user" },
  verification_hash: { type: String, select: false }, verification_expires: Date, verification_attempts: { type: Number, default: 0 }, verification_sent_at: Date,
  reset_hash: { type: String, select: false }, reset_expires: Date, reset_requested_at: Date,
  mfa_secret: { type: String, select: false }, mfa_enabled: { type: Boolean, default: false }, mfa_challenge_hash: { type: String, select: false }, mfa_challenge_expires: Date, mfa_attempts: { type: Number, default: 0 },
}, options);

const ProfileSchema = new Schema({
  user_email: { type: String, required: true, unique: true, index: true }, full_name: { type: String, default: "" },
  avatar_url: { type: String, default: "" }, city: { type: String, default: "" }, timezone: { type: String, default: "Asia/Kolkata" },
  profession: { type: String, default: "" }, interests: { type: [String], default: [] }, career_goal: { type: String, default: "" },
  target_role: { type: String, default: "" }, daily_target_hours: { type: Number, default: 4, min: 0.5, max: 16 },
  study_days: { type: [String], default: [] }, onboarding_complete: { type: Boolean, default: false },
  show_logs_to_group: { type: Boolean, default: true }, show_goals_to_group: { type: Boolean, default: true },
  notify_group_activity: { type: Boolean, default: true }, notify_daily_reminder: { type: Boolean, default: true },
  reminder_time: { type: String, default: "20:00" }, notify_weekly_summary: { type: Boolean, default: true },
}, options);

const StudySessionSchema = new Schema({
  user_email: { type: String, required: true, index: true }, user_name: { type: String, default: "" }, user_avatar: { type: String, default: "" },
  date: { type: String, required: true }, start_time: { type: String, required: true }, end_time: { type: String, required: true },
  duration_minutes: { type: Number, required: true, min: 0, max: 1440 }, subject: { type: String, required: true },
  topic: { type: String, default: "" }, notes: { type: String, default: "" }, resource_url: { type: String, default: "" },
  source: { type: String, enum: ["manual", "timer"], default: "manual" },
}, options);
StudySessionSchema.index({ user_email: 1, date: 1, start_time: 1 });

const StudyGroupSchema = new Schema({
  name: { type: String, required: true, maxlength: 80 }, description: { type: String, default: "" },
  invite_code: { type: String, required: true, unique: true, index: true }, owner_email: { type: String, required: true, index: true },
  owner_name: { type: String, default: "" }, member_emails: { type: [String], default: [], index: true },
  members: { type: [{ email: String, name: String, avatar_url: String, joined_date: String }], default: [] },
  announcements: { type: [{ id: String, author_name: String, content: String, created_date: String }], default: [] },
}, options);

const GroupInvitationSchema = new Schema({
  group_id: { type: String, required: true, index: true }, group_name: { type: String, default: "" },
  inviter_email: { type: String, default: "" }, inviter_name: { type: String, default: "" },
  invitee_email: { type: String, required: true, index: true }, status: { type: String, enum: ["pending", "accepted", "declined"], default: "pending" },
}, options);
GroupInvitationSchema.index({ group_id: 1, invitee_email: 1, status: 1 }, { unique: true, partialFilterExpression: { status: "pending" } });

const GoalSchema = new Schema({
  user_email: { type: String, required: true, index: true }, title: { type: String, required: true, maxlength: 120 },
  description: { type: String, default: "" }, category: { type: String, default: "" }, target_date: { type: String, default: "" },
  priority: { type: String, enum: ["high", "medium", "low"], default: "medium" },
  status: { type: String, enum: ["not_started", "in_progress", "completed"], default: "not_started" },
  progress: { type: Number, default: 0, min: 0, max: 100 }, share_with_group: { type: Boolean, default: false },
  group_id: { type: String, default: "" }, daily_target_minutes: { type: Number, default: 0 },
  milestones: { type: [{ id: String, title: String, done: Boolean, due_date: String }], default: [] },
}, options);

const DailyCheckInSchema = new Schema({
  user_email: { type: String, required: true, index: true }, date: { type: String, required: true },
  intention: { type: String, default: "" }, reflection: { type: String, default: "" },
  mood: { type: String, enum: ["great", "focused", "okay", "tired", "rough"] },
}, options);
DailyCheckInSchema.index({ user_email: 1, date: 1 }, { unique: true });

const NotificationSchema = new Schema({
  user_email: { type: String, required: true, index: true }, title: { type: String, required: true },
  message: { type: String, default: "" }, type: { type: String, enum: ["session", "reaction", "goal", "streak", "group", "system"], default: "system" },
  link: { type: String, default: "" }, read: { type: Boolean, default: false, index: true },
}, options);
NotificationSchema.index({ user_email: 1, createdAt: -1 });

const ActivitySchema = new Schema({
  actor_email: { type: String, required: true, index: true }, actor_name: { type: String, default: "" }, actor_avatar: { type: String, default: "" },
  type: { type: String, enum: ["session", "goal_completed", "milestone", "joined", "announcement"], default: "session" },
  group_id: { type: String, required: true, index: true }, group_name: { type: String, default: "" }, subject: { type: String, default: "" },
  topic: { type: String, default: "" }, duration_minutes: Number, session_date: String, message: { type: String, default: "" }, ref_id: { type: String, index: true },
  reactions: { type: [{ emoji: String, user_email: String, user_name: String }], default: [] },
  comments: { type: [{ id: String, author_email: String, author_name: String, content: String, created_date: String }], default: [] },
}, options);
ActivitySchema.index({ group_id: 1, createdAt: -1 });

export const User = modelFor("User", UserSchema);
export const Profile = modelFor("Profile", ProfileSchema);
export const StudySession = modelFor("StudySession", StudySessionSchema);
export const StudyGroup = modelFor("StudyGroup", StudyGroupSchema);
export const GroupInvitation = modelFor("GroupInvitation", GroupInvitationSchema);
export const Goal = modelFor("Goal", GoalSchema);
export const DailyCheckIn = modelFor("DailyCheckIn", DailyCheckInSchema);
export const Notification = modelFor("Notification", NotificationSchema);
export const Activity = modelFor("Activity", ActivitySchema);

export type UserRecord = InferSchemaType<typeof UserSchema>;
export type ProfileRecord = InferSchemaType<typeof ProfileSchema>;
