import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from "recharts";

export type GrowthPoint = { date: string; students: number; teachers: number };

const series = [
  { key: "students", label: "Students", color: "hsl(var(--success))" },
  { key: "teachers", label: "Teachers", color: "hsl(var(--chart-blue))" },
] as const;

const axisText = { fontSize: 12, fill: "hsl(var(--muted-foreground))" };

function LineKey({ color }: { color: string }) {
  return <span aria-hidden className="h-0.5 w-4 rounded-full" style={{ backgroundColor: color }} />;
}

function ChartTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-card px-3.5 py-2.5 shadow-md">
      <p className="mb-1.5 text-xs text-muted-foreground">{label}</p>
      {series.map((item) => (
        <p key={item.key} className="flex items-center gap-2 text-sm leading-6">
          <LineKey color={item.color} />
          <span className="tabular font-semibold text-forest">{payload.find((entry) => entry.dataKey === item.key)?.value}</span>
          <span className="text-muted-foreground">{item.label}</span>
        </p>
      ))}
    </div>
  );
}

/** Students and teachers over time. Same figures as a table for screen readers. */
export function GrowthChart({ data }: { data: GrowthPoint[] }) {
  const last = data[data.length - 1];
  return (
    <figure>
      <figcaption className="mb-4 flex flex-wrap gap-x-6 gap-y-1">
        {series.map((item) => (
          <span key={item.key} className="flex items-center gap-2 text-sm text-muted-foreground">
            <LineKey color={item.color} />
            {item.label}
            {last && <span className="tabular font-semibold text-forest">{last[item.key]}</span>}
          </span>
        ))}
      </figcaption>
      <div className="h-64" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -24 }}>
            <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
            <XAxis dataKey="date" tick={axisText} tickLine={false} axisLine={false} tickMargin={10} minTickGap={24} />
            <YAxis tick={axisText} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: "hsl(var(--eucalyptus))", strokeWidth: 1 }} />
            {series.map((item) => (
              <Line
                key={item.key}
                type="linear"
                dataKey={item.key}
                stroke={item.color}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 5, stroke: "hsl(var(--card))", strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>User growth</caption>
        <thead><tr><th>Period</th><th>Students</th><th>Teachers</th></tr></thead>
        <tbody>{data.map((point, index) => <tr key={index}><td>{point.date}</td><td>{point.students}</td><td>{point.teachers}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}
