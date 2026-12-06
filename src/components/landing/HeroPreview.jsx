import { Flame, Play, TrendingUp } from "lucide-react";

const timeline = [
  { subject: "DSA", topic: "Dynamic programming", time: "7:00 – 9:00", duration: "2h" },
  { subject: "Development", topic: "Next.js app router", time: "10:00 – 11:00", duration: "1h" },
  { subject: "SQL", topic: "Joins and indexing", time: "22:00 – 22:45", duration: "45m" },
];

const crew = [
  { name: "Mohan", hours: "18.5h", initials: "MO" },
  { name: "Rahul", hours: "16.0h", initials: "RA" },
  { name: "Ankit", hours: "14.5h", initials: "AN" },
];

const bars = [38, 54, 30, 66, 48, 82, 60];

export function HeroPreview() {
  return (
    <div className="relative">
      <div className="rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Today</p>
            <p className="mt-0.5 font-heading text-sm font-semibold text-foreground">Sunday, 29 Nov</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-2.5 py-1 text-xs font-semibold text-foreground">
            <Flame className="h-3.5 w-3.5 text-warning" />
            12-day streak
          </span>
        </div>

        <div className="mt-4 flex items-center justify-between gap-4 rounded-lg border border-border bg-background px-4 py-3.5">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Studied today</p>
            <p className="mt-1 font-heading text-3xl font-extrabold tracking-tight text-foreground num">
              3h 45m
            </p>
            <p className="mt-1 text-xs text-muted-foreground">of a 4h daily target</p>
          </div>
          <div className="relative h-16 w-16 shrink-0">
            <svg viewBox="0 0 80 80" className="h-16 w-16 -rotate-90">
              <circle cx="40" cy="40" r="34" fill="none" stroke="hsl(var(--border))" strokeWidth="7" />
              <circle
                cx="40"
                cy="40"
                r="34"
                fill="none"
                stroke="hsl(var(--primary))"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray="213.6"
                strokeDashoffset="47"
              />
            </svg>
            <span className="absolute inset-0 grid place-items-center text-xs font-bold text-foreground num">78%</span>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-border bg-background p-3">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">This week</p>
              <TrendingUp className="h-3.5 w-3.5 text-success" />
            </div>
            <p className="mt-1 font-heading text-lg font-bold text-foreground num">21.5h</p>
            <div className="mt-2 flex h-9 items-end gap-1">
              {bars.map((h, i) => (
                <div
                  key={i}
                  className={i === bars.length - 1 ? "flex-1 rounded-sm bg-primary" : "flex-1 rounded-sm bg-primary/25"}
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background p-3">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Crew leaderboard</p>
            <ul className="mt-1.5 space-y-1.5">
              {crew.map((c, i) => (
                <li key={c.name} className="flex items-center gap-2 text-xs">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-secondary text-[9px] font-bold text-foreground">
                    {c.initials}
                  </span>
                  <span className="flex-1 truncate font-medium text-foreground">{c.name}</span>
                  <span className="text-muted-foreground num">{c.hours}</span>
                  {i === 0 && <span className="text-[9px] font-bold text-primary">#1</span>}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-3 rounded-lg border border-border bg-background">
          {timeline.map((t, i) => (
            <div
              key={t.subject}
              className={`flex items-center gap-3 px-3 py-2.5 ${i > 0 ? "border-t border-border" : ""}`}
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-primary/10 text-[10px] font-bold text-primary">
                {t.subject.slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-foreground">{t.topic}</p>
                <p className="text-[11px] text-muted-foreground num">{t.time}</p>
              </div>
              <span className="rounded-md border border-border px-1.5 py-0.5 text-[11px] font-semibold text-foreground num">
                {t.duration}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between rounded-lg bg-primary px-3.5 py-2.5 text-primary-foreground">
          <span className="inline-flex items-center gap-2 text-xs font-semibold">
            <Play className="h-3.5 w-3.5" />
            Start focus session
          </span>
          <span className="text-[11px] opacity-80">00:00:00</span>
        </div>
      </div>

      <div className="pointer-events-none absolute -bottom-6 -left-4 hidden rounded-lg border border-border bg-card px-3 py-2 shadow-sm sm:block">
        <p className="text-[11px] font-medium text-muted-foreground">Mohan completed</p>
        <p className="text-xs font-bold text-foreground">2h of DSA today</p>
      </div>
    </div>
  );
}