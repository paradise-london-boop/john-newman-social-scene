import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipProps,
} from "recharts";
import { formatDay, formatShort } from "@/lib/format";
import { sortedByDate, type HistorySeries, type IgDailyRow } from "@/lib/dashboard";

const AXIS_TICK = { fill: "var(--muted-foreground)", fontSize: 11 };
const SERIES_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

export function seriesColor(index: number): string {
  return SERIES_COLORS[index % SERIES_COLORS.length] ?? "var(--chart-1)";
}

function ChartTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="border border-border-strong bg-panel px-3 py-2 text-xs">
      <div className="label-caps mb-1">
        {typeof label === "string" ? formatDay(label, true) : label}
      </div>
      {payload.map((entry) => (
        <div
          key={String(entry.dataKey)}
          className="flex items-center justify-between gap-4 tabular-nums"
        >
          <span className="text-muted-foreground">{entry.name}</span>
          <span className="font-bold text-bright">
            {typeof entry.value === "number" ? entry.value.toLocaleString("en-US") : "—"}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ReachChart({ rows }: { rows: IgDailyRow[] }) {
  const data = sortedByDate(rows);
  if (data.length === 0) return <p className="text-sm text-muted-foreground">No daily data yet.</p>;
  return (
    <div className="h-64 w-full sm:h-80" data-testid="reach-chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={(d: string) => formatDay(d)}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={{ stroke: "var(--border-strong)" }}
            minTickGap={28}
            tickMargin={8}
          />
          <YAxis
            tickFormatter={(v: number) => formatShort(v)}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
            width={48}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: "var(--border-strong)" }} />
          <Line
            type="linear"
            dataKey="reach"
            name="Accounts reached"
            stroke="var(--foreground)"
            strokeWidth={1.75}
            dot={false}
            activeDot={{ r: 3, fill: "var(--bright)", stroke: "var(--background)" }}
            connectNulls
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HistoryChart({ series }: { series: HistorySeries }) {
  if (series.dates.length === 0)
    return <p className="text-sm text-muted-foreground">No history yet.</p>;
  return (
    <div>
      <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-2">
        {series.platforms.map((platform, i) => (
          <li key={platform} className="label-caps flex items-center gap-2">
            <span
              aria-hidden
              className="inline-block h-0.5 w-4"
              style={{ backgroundColor: seriesColor(i) }}
            />
            {platform}
          </li>
        ))}
      </ul>
      <div className="h-64 w-full sm:h-80" data-testid="history-chart">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={series.points} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="date"
              ticks={series.dates}
              interval={0}
              tickFormatter={(d: string) => formatDay(d)}
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={{ stroke: "var(--border-strong)" }}
              tickMargin={8}
              padding={{ left: 24, right: 24 }}
            />
            <YAxis
              tickFormatter={(v: number) => formatShort(v)}
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={false}
              width={48}
              domain={[0, "auto"]}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: "var(--border-strong)" }} />
            {series.platforms.map((platform, i) => (
              <Line
                key={platform}
                type="linear"
                dataKey={platform}
                name={platform}
                stroke={seriesColor(i)}
                strokeWidth={1.75}
                dot={{ r: 3, fill: seriesColor(i), strokeWidth: 0 }}
                activeDot={{ r: 4 }}
                connectNulls
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
