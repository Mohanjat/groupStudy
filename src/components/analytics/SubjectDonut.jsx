import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { fmtDuration } from "@/lib/study";

const COLORS = ["#4338CA", "#059669", "#D97706", "#0284C7", "#7C3AED", "#DB2777", "#64748B"];

export function SubjectDonut({ subjects = [] }) {
  const top = subjects.slice(0, 6);
  const rest = subjects.slice(6);
  const data = [
    ...top.map((s) => ({ name: s.subject, value: s.minutes })),
    ...(rest.length ? [{ name: "Other", value: rest.reduce((t, s) => t + s.minutes, 0) }] : []),
  ].filter((d) => d.value > 0);

  const total = data.reduce((t, d) => t + d.value, 0);

  if (!data.length) {
    return <p className="py-10 text-center text-xs text-muted-foreground">No sessions in this range yet.</p>;
  }

  return (
    <div>
      <div className="relative h-[190px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="88%" paddingAngle={2} stroke="none">
              {data.map((entry, index) => (
                <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                borderRadius: 8,
                border: "1px solid hsl(var(--border))",
                fontSize: 12,
                background: "hsl(var(--card))",
                color: "hsl(var(--foreground))",
              }}
              formatter={(value) => [fmtDuration(value), "Studied"]}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="num font-heading text-lg font-bold text-foreground">{Math.round(total / 60)}h</span>
          <span className="text-[10px] text-muted-foreground">total</span>
        </div>
      </div>
      <ul className="mt-2 space-y-1">
        {data.map((entry, index) => (
          <li key={entry.name} className="flex items-center gap-2 text-[11px]">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
            <span className="min-w-0 flex-1 truncate text-foreground">{entry.name}</span>
            <span className="num text-muted-foreground">{fmtDuration(entry.value)}</span>
            <span className="num w-9 text-right font-semibold text-foreground">
              {Math.round((entry.value / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}