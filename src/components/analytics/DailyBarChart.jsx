import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fmtDuration, weekdayOfKey } from "@/lib/study";

const DAY_LETTER = ["S", "M", "T", "W", "T", "F", "S"];

export function DailyBarChart({ daily = [] }) {
  const dense = daily.length > 10;
  const data = daily.map((d) => ({
    label: dense ? String(Number(d.key.slice(8))) : DAY_LETTER[weekdayOfKey(d.key)],
    minutes: d.minutes,
    full: d.key,
  }));

  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -18 }} barCategoryGap={dense ? "20%" : "38%"}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
            axisLine={false}
            tickLine={false}
            interval={dense ? Math.ceil(data.length / 10) : 0}
          />
          <YAxis
            tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${Math.round(v / 60)}h`}
          />
          <Tooltip
            cursor={{ fill: "hsl(var(--secondary))" }}
            contentStyle={{
              borderRadius: 8,
              border: "1px solid hsl(var(--border))",
              fontSize: 12,
              background: "hsl(var(--card))",
              color: "hsl(var(--foreground))",
            }}
            formatter={(value) => [fmtDuration(value), "Studied"]}
            labelFormatter={(label, payload) => payload?.[0]?.payload?.full || label}
          />
          <Bar dataKey="minutes" fill="#4338CA" radius={[4, 4, 0, 0]} maxBarSize={dense ? 14 : 34} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}