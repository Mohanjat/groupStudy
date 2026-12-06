import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function encodeBase32(input: Buffer) {
  let bits = 0; let value = 0; let output = "";
  for (const byte of input) { value = (value << 8) | byte; bits += 8; while (bits >= 5) { output += alphabet[(value >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits) output += alphabet[(value << (5 - bits)) & 31];
  return output;
}
function decodeBase32(input: string) {
  let bits = 0; let value = 0; const output: number[] = [];
  for (const char of input.replace(/=+$/g, "").toUpperCase()) { const digit = alphabet.indexOf(char); if (digit < 0) throw new Error("Invalid authenticator secret."); value = (value << 5) | digit; bits += 5; if (bits >= 8) { output.push((value >>> (bits - 8)) & 255); bits -= 8; } }
  return Buffer.from(output);
}
export function newTotpSecret() { return encodeBase32(randomBytes(20)); }
export function verifyTotp(secret: string, code: string, now = Date.now()) {
  if (!/^\d{6}$/.test(code)) return false;
  const key = decodeBase32(secret); const counter = Math.floor(now / 30_000);
  for (let drift = -1; drift <= 1; drift++) {
    const buffer = Buffer.alloc(8); buffer.writeBigUInt64BE(BigInt(counter + drift));
    const digest = createHmac("sha1", key).update(buffer).digest(); const offset = digest[digest.length - 1] & 15;
    const binary = ((digest[offset] & 127) << 24) | ((digest[offset + 1] & 255) << 16) | ((digest[offset + 2] & 255) << 8) | (digest[offset + 3] & 255);
    const expected = String(binary % 1_000_000).padStart(6, "0");
    if (timingSafeEqual(Buffer.from(expected), Buffer.from(code))) return true;
  }
  return false;
}
