type LogValue = unknown;

const sensitiveKey = /password|passwd|secret|token|authorization|cookie|session[_-]?(?:token|id)|otp|verification|reset_hash|api[_-]?key|credential|signature|client_secret|state|nonce|otpauth|(^|[_-])code($|[_-])/i;
const MAX_DEPTH = 8;
const MAX_ARRAY_ITEMS = 100;
const MAX_LOG_LENGTH = 30_000;

export function debugLogsEnabled() {
  return typeof process !== "undefined" && (process.env.NODE_ENV !== "production" || process.env.DEBUG_LOGS === "true");
}

export function redactForLog(value: LogValue, key = "", depth = 0): LogValue {
  if (sensitiveKey.test(key)) return "[REDACTED]";
  if (depth > MAX_DEPTH) return "[MAX_DEPTH]";
  if (typeof value === "string") return value
    .replace(/(mongodb(?:\+srv)?:\/\/)[^@\s]+@/gi, "$1[REDACTED]@")
    .replace(/(Bearer\s+)[A-Za-z0-9._~-]+/gi, "$1[REDACTED]");
  if (value === null || value === undefined || typeof value === "number" || typeof value === "boolean") return value;
  if (value instanceof Error) return { name: value.name, message: value.message, stack: value.stack };
  if (value instanceof Date) return value.toISOString();
  if (typeof Buffer !== "undefined" && Buffer.isBuffer(value)) return `[Buffer ${value.length} bytes]`;
  if (Array.isArray(value)) {
    const items = value.slice(0, MAX_ARRAY_ITEMS).map((item) => redactForLog(item, "", depth + 1));
    if (value.length > MAX_ARRAY_ITEMS) items.push(`[${value.length - MAX_ARRAY_ITEMS} more items]`);
    return items;
  }
  if (typeof value === "object") {
    const object = value as Record<string, unknown>;
    if (typeof object.toHexString === "function") return String(object);
    const output: Record<string, LogValue> = {};
    for (const [childKey, childValue] of Object.entries(object)) {
      output[childKey] = redactForLog(childValue, childKey, depth + 1);
    }
    return output;
  }
  return String(value);
}

export function debugLog(scope: string, event: string, details?: LogValue) {
  try {
    if (!debugLogsEnabled()) return;
    let serialized: string | undefined;
    if (details !== undefined) serialized = JSON.stringify(redactForLog(details));
    if (serialized && serialized.length > MAX_LOG_LENGTH) serialized = `${serialized.slice(0, MAX_LOG_LENGTH)}…[truncated]`;
    console.debug(`[debug:${scope}] ${event}${serialized === undefined ? "" : ` ${serialized}`}`);
  } catch {
    // Logging must never change application behavior, even for circular or unserializable values.
  }
}

export async function traceCall<T>(scope: string, operation: string, input: LogValue, callback: () => Promise<T>): Promise<T> {
  const startedAt = Date.now();
  debugLog(scope, `${operation}.request`, input);
  try {
    const result = await callback();
    debugLog(scope, `${operation}.response`, { durationMs: Date.now() - startedAt, data: result });
    return result;
  } catch (error) {
    debugLog(scope, `${operation}.error`, { durationMs: Date.now() - startedAt, input, error });
    throw error;
  }
}
