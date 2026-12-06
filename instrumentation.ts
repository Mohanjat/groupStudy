import { debugLog } from "@db/debug/logger";

export function onRequestError(
  error: unknown,
  request: { method: string; path: string },
  context: { routePath: string; routeType: string; renderSource?: string; revalidateReason?: string },
) {
  debugLog("next-request", "unhandled_error", {
    method: request.method,
    path: request.path,
    ...context,
    error,
  });
}
