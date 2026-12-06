import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@db/auth/session";

export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  const user = await getCurrentUser(); if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cloud = process.env.CLOUDINARY_CLOUD_NAME; const key = process.env.CLOUDINARY_API_KEY; const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud || !key || !secret) return NextResponse.json({ error: "Avatar storage is not configured." }, { status: 503 });
  const form = await request.formData(); const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 });
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "Use a JPG, PNG, or WebP image under 5 MB." }, { status: 400 });
  const timestamp = Math.floor(Date.now() / 1000); const folder = process.env.CLOUDINARY_FOLDER?.replace(/^\/+|\/+$/g, "") || "focuscrew"; const publicId = `${folder}/${user.id}/avatar`;
  const signature = createHash("sha1").update(`public_id=${publicId}&timestamp=${timestamp}${secret}`).digest("hex");
  const upload = new FormData(); upload.set("file", file); upload.set("api_key", key); upload.set("timestamp", String(timestamp)); upload.set("public_id", publicId); upload.set("signature", signature);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud)}/image/upload`, { method: "POST", body: upload, cache: "no-store" });
  if (!response.ok) return NextResponse.json({ error: "The image could not be uploaded." }, { status: 502 });
  const result = await response.json() as { secure_url?: string };
  if (!result.secure_url) return NextResponse.json({ error: "The image provider returned no URL." }, { status: 502 });
  return NextResponse.json({ file_url: result.secure_url }, { headers: { "Cache-Control": "private, no-store" } });
}
