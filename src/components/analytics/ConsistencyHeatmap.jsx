import { fmtDuration, formatKeyNumeric, weekdayOfKey } from "@/lib/study";

const DAY_LETTER = ["S", "M", "T", "W", "T", "F", "S"];

export function ConsistencyHeatmap({ daily = [], target = 240 }) {
  const max = Math.max(target, ...daily.map((d) => d.minutes), 1);

  return (
    <div>
      <div className="grid grid-cols-7 gap-1">
        {DAY_LETTER.map((letter, i) => (
          <span key={`${letter}-${i}`} className="text-center text-[9px] font-semibold uppercase text-muted-foreground">
            {letter}
          </span>
        ))}
        {Array.from({ length: weekdayOfKey(daily[0]?.key || new Date().toISOString().slice(0, 10)) }).map((_, i) => (
          <span key={`pad-${i}`} />
        ))}
        {daily.map((d) => {
          const intensity = d.minutes ? Math.min(1, 0.18 + (d.minutes / max) * 0.82) : 0;
          return (
            <span
              key={d.key}
              title={`${formatKeyNumeric(d.key)} · ${fmtDuration(d.minutes)}`}
              className="aspect-square rounded-[3px] border border-border/60"
              style={{
                backgroundColor: d.minutes ? `hsl(var(--primary) / ${intensity.toFixed(2)})` : "hsl(var(--secondary))",
              }}
            />
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] text-muted-foreground">
        <span>Less</span>
        {[0.18, 0.4, 0.62, 0.84, 1].map((alpha) => (
          <span
            key={alpha}
            className="h-2.5 w-2.5 rounded-[2px]"
            style={{ backgroundColor: `hsl(var(--primary) / ${alpha})` }}
          />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}