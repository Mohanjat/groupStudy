import { getAnalytics as getAnalyticsAction, getDashboard as getDashboardAction } from "@db/actions/analytics";
type Payload = { data: unknown } | unknown;
const unwrap = (input: Payload) => input && typeof input === "object" && "data" in input ? input.data : input;
export const getDashboard = () => getDashboardAction();
export const getAnalytics = (input: Payload) => getAnalyticsAction(unwrap(input));
