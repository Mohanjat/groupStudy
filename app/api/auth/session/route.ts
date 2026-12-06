import { NextResponse } from "next/server";
import { getCurrentUser } from "@db/auth/session";
import { debugLog } from "@db/debug/logger";

export const dynamic = "force-dynamic";
export async function GET() {
  debugLog("http", "request", { method: "GET", path: "/api/auth/session" });
  try {
    const user = await getCurrentUser();
    debugLog("http", "response", { method: "GET", path: "/api/auth/session", status: 200, data: { user } });
    return NextResponse.json({ user }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    debugLog("http", "error", { method: "GET", path: "/api/auth/session", error });
    throw error;
  }
}
