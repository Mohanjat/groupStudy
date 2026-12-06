import { NextResponse } from "next/server";
import { getCurrentUser } from "@db/auth/session";

export const dynamic = "force-dynamic";
export async function GET() { return NextResponse.json({ user: await getCurrentUser() }, { headers: { "Cache-Control": "private, no-store" } }); }
