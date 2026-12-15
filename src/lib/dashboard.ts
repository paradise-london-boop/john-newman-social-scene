import { z } from "zod";
import { DATA_BASE } from "@/config";

const metricRow = z.object({
  key: z.string(),
  platform: z.string(),
  metric: z.string(),
  window: z.string(),
  value: z.number().nullable(),
});
const igDailyRow = z.object({
  date: z.string(),
  reach: z.number().nullable(),
  views: z.number().nullable(),
  follows: z.number().nullable(),
});
const audienceRow = z.object({
  platform: z.string(),
  kind: z.string(),
  label: z.string(),
  share: z.number(),
});
const historyRow = z.object({ date: z.string(), platform: z.string(), followers: z.number() });
const num = z.number().nullable();
const topContentRow = z.object({
  id: z.string(),
  platform: z.string(),
  format: z.string(),
  posted: z.string(),
  caption: z.string(),
  views: num,
  interactions: num,
  shares: num,
  saves: num,
  follows: num,
  thumb: z.string().nullable(),
  link: z.string().nullable(),
});

const rowsOf = <T extends z.ZodType>(row: T) => z.object({ rows: z.array(row) });

export const DATA_FILES = {
  metrics: rowsOf(metricRow),
  ig_daily: rowsOf(igDailyRow),
  audience: rowsOf(audienceRow),
  history: rowsOf(historyRow),
  top_content: rowsOf(topContentRow),
} as const;

export type DataFileName = keyof typeof DATA_FILES;
export const DATA_FILE_NAMES = Object.keys(DATA_FILES) as DataFileName[];

export type MetricRow = z.infer<typeof metricRow>;
export type IgDailyRow = z.infer<typeof igDailyRow>;
export type AudienceRow = z.infer<typeof audienceRow>;
export type HistoryRow = z.infer<typeof historyRow>;
export type TopContentRow = z.infer<typeof topContentRow>;

export type DashboardData = {
  metrics: MetricRow[];
  igDaily: IgDailyRow[];
  audience: AudienceRow[];
  history: HistoryRow[];
  topContent: TopContentRow[];
};

export async function loadDataFile<N extends DataFileName>(
  name: N,
): Promise<z.infer<(typeof DATA_FILES)[N]>["rows"]> {
  const url = `${DATA_BASE.replace(/\/+$/, "")}/${name}.json`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`${name}.json could not be loaded (HTTP ${res.status})`);
  let json: unknown;
  try {
    json = await res.json();
  } catch {
    throw new Error(`${name}.json is not valid JSON`);
  }
  const parsed = DATA_FILES[name].safeParse(json);
  if (!parsed.success) throw new Error(`${name}.json does not have the expected shape`);
  return parsed.data.rows as z.infer<(typeof DATA_FILES)[N]>["rows"];
}

/* ---------- derived values ---------- */

export const FOLLOWER_KEYS = [
  "yt_subscribers",
  "fb_followers",
  "ig_followers",
  "tt_followers",
] as const;

export function metricValue(metrics: MetricRow[], key: string): number | null {
  return metrics.find((m) => m.key === key)?.value ?? null;
}

export function totalFollowers(metrics: MetricRow[]): number {
  return FOLLOWER_KEYS.reduce((sum, key) => sum + (metricValue(metrics, key) ?? 0), 0);
}

export function peakReach(igDaily: IgDailyRow[]): { date: string; reach: number } | null {
  let best: { date: string; reach: number } | null = null;
  for (const row of igDaily) {
    if (row.reach !== null && (best === null || row.reach > best.reach)) {
      best = { date: row.date, reach: row.reach };
    }
  }
  return best;
}

const byDate = <T extends { date: string }>(rows: T[]) =>
  [...rows].sort((a, b) => a.date.localeCompare(b.date));

export function sortedByDate<T extends { date: string }>(rows: T[]): T[] {
  return byDate(rows);
}

/** Sums over the latest 7 days of ig_daily; null counts as 0. */
export function igLast7Days(igDaily: IgDailyRow[]): { views: number; follows: number } {
  return byDate(igDaily)
    .slice(-7)
    .reduce(
      (acc, row) => ({
        views: acc.views + (row.views ?? 0),
        follows: acc.follows + (row.follows ?? 0),
      }),
      { views: 0, follows: 0 },
    );
}

export function topByViews(rows: TopContentRow[], count: number): TopContentRow[] {
  return [...rows].sort((a, b) => (b.views ?? -1) - (a.views ?? -1)).slice(0, count);
}

export type AudienceSummary = {
  platform: string;
  countries: AudienceRow[];
  age: AudienceRow | null;
  women: number | null;
};

export function audienceSummary(rows: AudienceRow[], platform: string): AudienceSummary {
  const own = rows.filter((r) => r.platform === platform);
  const ranked = (kind: string) =>
    own.filter((r) => r.kind === kind).sort((a, b) => b.share - a.share);
  return {
    platform,
    countries: ranked("Country").slice(0, 3),
    age: ranked("Age")[0] ?? null,
    women: own.find((r) => r.kind === "Gender" && r.label === "Women")?.share ?? null,
  };
}

export type HistorySeries = {
  dates: string[];
  platforms: string[];
  points: Array<Record<string, string | number>>;
};

export function historySeries(rows: HistoryRow[]): HistorySeries {
  const dates = [...new Set(rows.map((r) => r.date))].sort();
  const platforms = [...new Set(rows.map((r) => r.platform))];
  const points = dates.map((date) => {
    const point: Record<string, string | number> = { date };
    for (const row of rows) if (row.date === date) point[row.platform] = row.followers;
    return point;
  });
  return { dates, platforms, points };
}

export function latestHistoryDate(rows: HistoryRow[]): string | null {
  return rows.reduce<string | null>(
    (max, r) => (max === null || r.date > max ? r.date : max),
    null,
  );
}
