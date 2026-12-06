export const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function dateKeyFromDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayKey(timeZone) {
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).formatToParts(new Date());
      const get = (t) => parts.find((p) => p.type === t)?.value;
      const y = get("year");
      const m = get("month");
      const d = get("day");
      if (y && m && d) return `${y}-${m}-${d}`;
    } catch {
      /* fall through to local date */
    }
  }
  return dateKeyFromDate(new Date());
}

export function nowTime(timeZone) {
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).formatToParts(new Date());
      const get = (t) => parts.find((p) => p.type === t)?.value;
      const h = get("hour");
      const m = get("minute");
      if (h && m) return `${h}:${m}`;
    } catch {
      /* ignore */
    }
  }
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function parseKey(key) {
  const [y, m, d] = String(key).split("-").map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0));
}

export function addDays(key, n) {
  const d = parseKey(key);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function startOfWeekKey(key) {
  const d = parseKey(key);
  const dow = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - dow);
  return d.toISOString().slice(0, 10);
}

export function endOfWeekKey(key) {
  return addDays(startOfWeekKey(key), 6);
}

export function startOfMonthKey(key) {
  return `${String(key).slice(0, 7)}-01`;
}

export function endOfMonthKey(key) {
  const d = parseKey(key);
  const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0, 12));
  return end.toISOString().slice(0, 10);
}

export function rangeKeys(from, to) {
  const out = [];
  let cursor = from;
  let guard = 0;
  while (cursor <= to && guard < 400) {
    out.push(cursor);
    cursor = addDays(cursor, 1);
    guard += 1;
  }
  return out;
}

export function daysBetween(from, to) {
  return Math.max(1, Math.round((parseKey(to) - parseKey(from)) / 86400000) + 1);
}

export function formatKeyShort(key) {
  return parseKey(key).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatKeyLong(key) {
  return parseKey(key).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatKeyNumeric(key) {
  return parseKey(key).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function weekdayOfKey(key) {
  return parseKey(key).getUTCDay();
}

export function toMinutes(time) {
  const [h, m] = String(time || "0:0").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function crossesMidnight(start, end) {
  return toMinutes(end) <= toMinutes(start);
}

export function minutesBetween(start, end) {
  let mins = toMinutes(end) - toMinutes(start);
  if (mins <= 0) mins += 1440;
  return mins;
}

export function intervalsOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

export function sessionInterval(session) {
  const start = toMinutes(session.start_time);
  const duration = Number(session.duration_minutes) || minutesBetween(session.start_time, session.end_time);
  return { start, end: start + duration };
}

export function fmtDuration(mins) {
  const total = Math.max(0, Math.round(Number(mins) || 0));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (!h) return `${m}m`;
  if (!m) return `${h}h`;
  return `${h}h ${m}m`;
}

export function fmtHours(mins) {
  const h = (Number(mins) || 0) / 60;
  const rounded = Math.round(h * 10) / 10;
  return `${rounded % 1 === 0 ? rounded.toFixed(0) : rounded.toFixed(1)}h`;
}

export function timeLabel(time) {
  if (!time) return "";
  const [h, m] = String(time).split(":").map(Number);
  const suffix = h < 12 ? "AM" : "PM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m || 0).padStart(2, "0")} ${suffix}`;
}

export function greetingFor(hour) {
  if (hour < 5) return "Still going";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  if (hour < 21) return "Good evening";
  return "Good night";
}

export function currentHour(timeZone) {
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", hour12: false }).formatToParts(
        new Date(),
      );
      const h = Number(parts.find((p) => p.type === "hour")?.value);
      if (!Number.isNaN(h)) return h;
    } catch {
      /* ignore */
    }
  }
  return new Date().getHours();
}

export function computeStreak(dates, today) {
  const set = dates instanceof Set ? dates : new Set(dates);
  let cursor = set.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (set.has(cursor) && streak < 1000) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function sumMinutes(sessions) {
  return (sessions || []).reduce((total, s) => total + (Number(s.duration_minutes) || 0), 0);
}

export function groupByDate(sessions) {
  const map = new Map();
  for (const s of sessions || []) {
    if (!map.has(s.date)) map.set(s.date, []);
    map.get(s.date).push(s);
  }
  for (const list of map.values()) {
    list.sort((a, b) => toMinutes(a.start_time) - toMinutes(b.start_time));
  }
  return map;
}

export function initialsOf(name, email) {
  const source = (name || email || "?").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

export function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export const TIMEZONES = [
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Europe/London",
  "Europe/Berlin",
  "Europe/Lisbon",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Sao_Paulo",
  "Australia/Sydney",
  "UTC",
];

export const SUBJECT_PRESETS = [
  "DSA",
  "Development",
  "System Design",
  "SQL",
  "Python",
  "Spark",
  "AWS",
  "AI / ML",
  "Quant",
  "Reasoning",
  "Mock Test",
  "Revision",
];

export const STUDY_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];