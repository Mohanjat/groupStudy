import { addMilestone as addMilestoneAction, deleteAccount as deleteAccountAction, deleteGoal as deleteGoalAction, deleteSession as deleteSessionAction, getBootstrap, getCheckIn as getCheckInAction, listGoals, listNotifications, listSessions as listSessionsAction, markNotificationsRead as markNotificationsReadAction, saveCheckIn as saveCheckInAction, saveGoal as saveGoalAction, saveProfile as saveProfileAction, saveSession as saveSessionAction, toggleMilestone as toggleMilestoneAction } from "@db/actions/data";

type Payload = { data: unknown } | unknown;
const unwrap = (input: Payload) => input && typeof input === "object" && "data" in input ? input.data : input;
export { getBootstrap, listGoals, listNotifications };
export const saveProfile = (input: Payload) => saveProfileAction(unwrap(input));
export const listSessions = (input: Payload) => listSessionsAction(unwrap(input));
export const saveSession = (input: Payload) => saveSessionAction(unwrap(input));
export const deleteSession = (input: Payload) => deleteSessionAction(unwrap(input));
export const saveGoal = (input: Payload) => saveGoalAction(unwrap(input));
export const deleteGoal = (input: Payload) => deleteGoalAction(unwrap(input));
export const toggleMilestone = (input: Payload) => toggleMilestoneAction(unwrap(input));
export const addMilestone = (input: Payload) => addMilestoneAction(unwrap(input));
export const markNotificationsRead = (input: Payload) => markNotificationsReadAction(unwrap(input));
export const getCheckIn = (input: Payload) => getCheckInAction(unwrap(input));
export const saveCheckIn = (input: Payload) => saveCheckInAction(unwrap(input));
export const deleteAccount = () => deleteAccountAction();
