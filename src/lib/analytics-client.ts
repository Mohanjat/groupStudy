import { getAnalytics as getAnalyticsAction, getDashboard as getDashboardAction } from "@db/actions/analytics";
import { traceCall } from "@db/debug/logger";
type Payload = { data: unknown } | unknown;
const unwrap = (input: Payload) => input && typeof input === "object" && "data" in input ? input.data : input;
export const getDashboard = () => traceCall("server-action", "getDashboard", undefined, () => getDashboardAction());
export const getAnalytics = (input: Payload) => traceCall("server-action", "getAnalytics", unwrap(input), () => getAnalyticsAction(unwrap(input)));
