import { addComment as addCommentAction, addReaction as addReactionAction, createGroup as createGroupAction, getFeed as getFeedAction, getGroupDetail as getGroupDetailAction, getGroupsOverview, getLeaderboard as getLeaderboardAction, inviteMember as inviteMemberAction, joinGroup as joinGroupAction, leaveGroup as leaveGroupAction, postAnnouncement as postAnnouncementAction, removeMember as removeMemberAction, respondInvitation as respondInvitationAction } from "@db/actions/groups";

type Payload = { data: unknown } | unknown;
const unwrap = (input: Payload) => input && typeof input === "object" && "data" in input ? input.data : input;
export { getGroupsOverview };
export const createGroup = (input: Payload) => createGroupAction(unwrap(input));
export const joinGroup = (input: Payload) => joinGroupAction(unwrap(input));
export const inviteMember = (input: Payload) => inviteMemberAction(unwrap(input));
export const respondInvitation = (input: Payload) => respondInvitationAction(unwrap(input));
export const getGroupDetail = (input: Payload) => getGroupDetailAction(unwrap(input));
export const getFeed = (input: Payload) => getFeedAction(unwrap(input));
export const getLeaderboard = (input: Payload) => getLeaderboardAction(unwrap(input));
export const postAnnouncement = (input: Payload) => postAnnouncementAction(unwrap(input));
export const leaveGroup = (input: Payload) => leaveGroupAction(unwrap(input));
export const removeMember = (input: Payload) => removeMemberAction(unwrap(input));
export const addReaction = (input: Payload) => addReactionAction(unwrap(input));
export const addComment = (input: Payload) => addCommentAction(unwrap(input));
