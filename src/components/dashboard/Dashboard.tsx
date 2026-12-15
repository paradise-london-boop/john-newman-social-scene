import { useQueries } from "@tanstack/react-query";
import { formatDay, formatPercent, formatShort } from "@/lib/format";
import {
  DATA_FILE_NAMES,
  audienceSummary,
  historySeries,
  igLast7Days,
  latestHistoryDate,
  loadDataFile,
  metricValue,
  peakReach,
  topByViews,
  totalFollowers,
  type DashboardData,
  type MetricRow,
  type TopContentRow,
} from "@/lib/dashboard";
import { HistoryChart, ReachChart } from "./charts";
import { KpiGrid, Note, Section } from "./primitives";

const LOGO = "/images/jn-logo.png";
const HERO = "/images/hero-mainstage.jpg";
const PLATFORM_TABLES = ["Instagram", "TikTok", "YouTube", "Facebook"];
const AUDIENCE_PLATFORMS = ["Instagram", "Facebook", "TikTok"];

function useDashboardData() {
  const results = useQueries({
    queries: DATA_FILE_NAMES.map((name) => ({
      queryKey: ["dashboard-data", name] as const,
      queryFn: () => loadDataFile(name),
      staleTime: 5 * 60_000,
      retry: 1,
    })),
  });
  const errors = results.flatMap((r) => (r.error ? [r.error.message] : []));
  const refetch = () => {
    for (const r of results) if (r.isError) void r.refetch();
  };
  if (errors.length > 0) return { status: "error" as const, errors, refetch };
  const [metrics, igDaily, audience, history, topContent] = results.map((r) => r.data);
  if (!metrics || !igDaily || !audience || !history || !topContent) {
    return { status: "loading" as const };
  }
  return {
    status: "ready" as const,
    data: { metrics, igDaily, audience, history, topContent } as DashboardData,
  };
}

export function Dashboard() {
  const state = useDashboardData();
  const data = state.status === "ready" ? state.data : null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Hero data={data} />
      <main className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        {state.status === "loading" ? (
          <div role="status" className="border-t border-border py-20">
            <p className="label-caps">Loading data</p>
            <p className="mt-3 text-sm text-muted-foreground">Fetching the latest numbers.</p>
          </div>
        ) : null}
        {state.status === "error" ? (
          <div role="alert" className="my-10 border border-border-strong bg-panel p-6 sm:p-8">
            <p className="label-caps text-destructive">Data could not be loaded</p>
            <ul className="mt-3 space-y-1 text-sm">
              {state.errors.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
            <button
              type="button"
              onClick={state.refetch}
              className="label-caps mt-6 border border-border-strong px-4 py-2 text-foreground hover:bg-background"
            >
              Try again
            </button>
          </div>
        ) : null}
        {data ? <Sections data={data} /> : null}
      </main>
      <Footer data={data} />
    </div>
  );
}

function Hero({ data }: { data: DashboardData | null }) {
  const peak = data ? peakReach(data.igDaily) : null;
  return (
    <header>
      <div className="mx-auto flex w-full max-w-7xl items-center px-5 py-6 sm:px-8 sm:py-8">
        <img
          src={LOGO}
          alt="John Newman"
          width={1229}
          height={110}
          className="h-auto w-[240px] max-w-[70vw]"
        />
      </div>
      <div className="relative h-[60vh] min-h-[380px] w-full overflow-hidden">
        <img
          src={HERO}
          alt="John Newman on a festival main stage in front of a huge crowd"
          width={1920}
          height={1080}
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div aria-hidden className="hero-fade absolute inset-0" />
        <div className="absolute inset-x-0 bottom-0">
          <div className="mx-auto w-full max-w-7xl px-5 pb-8 sm:px-8 sm:pb-12">
            <h1 className="text-[2.75rem] leading-[0.95] font-bold tracking-tight text-bright sm:text-7xl lg:text-8xl">
              Social dashboard
            </h1>
            {data ? (
              <p
                className="mt-4 max-w-2xl text-base leading-snug text-foreground sm:mt-6 sm:text-xl"
                data-testid="lede"
              >
                John has {formatShort(totalFollowers(data.metrics))} followers across YouTube,
                Facebook, Instagram and TikTok.
                {peak
                  ? ` Instagram reach peaked at ${formatShort(peak.reach)} accounts on ${formatDay(peak.date)}.`
                  : null}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}

function Sections({ data }: { data: DashboardData }) {
  const m = (key: string) => metricValue(data.metrics, key);
  const week = igLast7Days(data.igDaily);
  const top = topByViews(data.topContent, 6);
  const best = top[0];

  return (
    <>
      <section className="py-10 sm:py-14" aria-labelledby="this-week">
        <div className="border border-border-strong bg-panel p-5 sm:p-8">
          <h2 id="this-week" className="label-caps text-[0.8125rem] text-foreground">
            This week in numbers
          </h2>
          {best ? (
            <p
              className="mt-5 max-w-4xl text-xl leading-snug font-bold text-bright sm:text-3xl"
              data-testid="highlight"
            >
              Top post: “{best.caption}”, with {formatShort(best.views)} views
              {best.follows !== null ? ` and ${formatShort(best.follows)} new follows` : ""}.
            </p>
          ) : null}
          <div className="mt-8">
            <KpiGrid
              tone="panel"
              items={[
                { label: "Instagram views", value: week.views, sub: "Last 7 days" },
                { label: "Instagram new follows", value: week.follows, sub: "Last 7 days" },
                { label: "TikTok views", value: m("tt_views_7d"), sub: "Last 7 days" },
                {
                  label: "TikTok new followers",
                  value: m("tt_net_followers_7d"),
                  sub: "Last 7 days",
                },
                { label: "TikTok likes", value: m("tt_likes_7d"), sub: "Last 7 days" },
              ]}
            />
          </div>

          <h3 className="label-caps mt-10 mb-5 text-foreground">Top performing content</h3>
          {top.length > 0 ? (
            <ol className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {top.map((row, i) => (
                <ContentCard key={row.id} row={row} rank={i + 1} />
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">No posts in the last 7 days.</p>
          )}
          <Note>
            Posts published in the last 7 days, ranked by views. Instagram posts crossposted to
            Facebook count views on both.
          </Note>
        </div>
      </section>

      <Section title="Following">
        <KpiGrid
          items={[
            { label: "Total followers", value: totalFollowers(data.metrics) },
            { label: "YouTube subscribers", value: m("yt_subscribers") },
            { label: "Facebook", value: m("fb_followers") },
            { label: "Instagram", value: m("ig_followers") },
            { label: "TikTok", value: m("tt_followers") },
          ]}
        />
      </Section>

      <Section title="Reach">
        <KpiGrid
          items={[
            { label: "Instagram views", value: m("ig_views_28d"), sub: "Last 28 days" },
            { label: "TikTok views", value: m("tt_views_28d"), sub: "Last 28 days" },
            { label: "Instagram views", value: m("ig_views_ytd"), sub: "2026 so far" },
            { label: "TikTok views", value: m("tt_views_365d"), sub: "Last 12 months" },
            { label: "YouTube views", value: m("yt_lifetime_views"), sub: "Lifetime" },
          ]}
        />
      </Section>

      <Section title="Instagram accounts reached by day" caps={false}>
        <ReachChart rows={data.igDaily} />
      </Section>

      <Section title="By platform">
        <div className="grid grid-cols-1 gap-x-10 gap-y-10 md:grid-cols-2">
          {PLATFORM_TABLES.map((platform) => (
            <PlatformTable
              key={platform}
              platform={platform}
              rows={data.metrics.filter((r) => r.platform === platform)}
            />
          ))}
        </div>
      </Section>

      <Section title="Audience">
        <AudienceTable data={data} />
        <Note>Share of followers.</Note>
      </Section>

      <Section title="Followers over time" caps={false}>
        <HistoryChart series={historySeries(data.history)} />
      </Section>
    </>
  );
}

function ContentCard({ row, rank }: { row: TopContentRow; rank: number }) {
  const stats = [
    { label: "interactions", value: row.interactions },
    { label: "shares", value: row.shares },
    { label: "saves", value: row.saves },
    { label: "new follows", value: row.follows },
  ].filter((s): s is { label: string; value: number } => s.value !== null);

  const thumb = row.thumb ? (
    <img
      src={row.thumb}
      alt=""
      loading="lazy"
      decoding="async"
      className="aspect-[4/3] w-full bg-background object-cover"
    />
  ) : (
    <div className="aspect-[4/3] w-full bg-background" />
  );

  return (
    <li className="flex min-w-0 flex-col" data-testid="content-card">
      {row.link ? (
        <a
          href={row.link}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open post: ${row.caption}`}
          className="block outline-offset-4 transition-opacity hover:opacity-85"
        >
          {thumb}
        </a>
      ) : (
        thumb
      )}
      <p className="label-caps mt-4">
        {String(rank).padStart(2, "0")} · {row.platform} · {row.format} · {formatDay(row.posted)}
      </p>
      <p className="mt-2 flex items-baseline gap-2">
        <span className="text-4xl leading-none font-bold tracking-tight text-bright tabular-nums sm:text-5xl">
          {formatShort(row.views)}
        </span>
        <span className="label-caps">Views</span>
      </p>
      <p className="mt-3 text-sm leading-snug text-foreground">{row.caption}</p>
      {stats.length > 0 ? (
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground tabular-nums">
          {stats.map((s) => `${formatShort(s.value)} ${s.label}`).join(" · ")}
        </p>
      ) : null}
    </li>
  );
}

const TH = "label-caps border-b border-border-strong py-2 text-left font-bold";
const TD = "border-b border-border py-2.5 align-top text-sm";

function PlatformTable({ platform, rows }: { platform: string; rows: MetricRow[] }) {
  return (
    <div className="min-w-0">
      <h3 className="mb-3 text-lg font-bold text-bright">{platform}</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No metrics yet.</p>
      ) : (
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th scope="col" className={TH}>
                Metric
              </th>
              <th scope="col" className={`${TH} px-3`}>
                Window
              </th>
              <th scope="col" className={`${TH} text-right`}>
                Value
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                <td className={TD}>{row.metric}</td>
                <td className={`${TD} px-3 text-muted-foreground`}>{row.window}</td>
                <td className={`${TD} text-right font-bold text-bright tabular-nums`}>
                  {formatShort(row.value)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function AudienceTable({ data }: { data: DashboardData }) {
  const rows = AUDIENCE_PLATFORMS.map((p) => audienceSummary(data.audience, p));
  const countries = (r: (typeof rows)[number]) =>
    r.countries.length > 0
      ? r.countries.map((c) => `${c.label} ${formatPercent(c.share)}`).join(", ")
      : "—";
  const age = (r: (typeof rows)[number]) =>
    r.age ? `${r.age.label} (${formatPercent(r.age.share)})` : "—";
  const women = (r: (typeof rows)[number]) => (r.women !== null ? formatPercent(r.women) : "—");

  return (
    <>
      <table className="hidden w-full border-collapse md:table">
        <thead>
          <tr>
            <th scope="col" className={TH}>
              Platform
            </th>
            <th scope="col" className={`${TH} px-3`}>
              Top countries
            </th>
            <th scope="col" className={`${TH} px-3`}>
              Largest age group
            </th>
            <th scope="col" className={`${TH} text-right`}>
              Women
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.platform}>
              <th scope="row" className={`${TD} text-left font-bold text-bright`}>
                {r.platform}
              </th>
              <td className={`${TD} px-3 tabular-nums`}>{countries(r)}</td>
              <td className={`${TD} px-3 tabular-nums`}>{age(r)}</td>
              <td className={`${TD} text-right font-bold text-bright tabular-nums`}>{women(r)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="border-t border-border-strong md:hidden">
        {rows.map((r) => (
          <div key={r.platform} className="border-b border-border py-4">
            <h3 className="text-lg font-bold text-bright">{r.platform}</h3>
            <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm tabular-nums">
              <dt className="label-caps pt-0.5">Top countries</dt>
              <dd>{countries(r)}</dd>
              <dt className="label-caps pt-0.5">Largest age group</dt>
              <dd>{age(r)}</dd>
              <dt className="label-caps pt-0.5">Women</dt>
              <dd className="font-bold text-bright">{women(r)}</dd>
            </dl>
          </div>
        ))}
      </div>
    </>
  );
}

function Footer({ data }: { data: DashboardData | null }) {
  const updated = data ? latestHistoryDate(data.history) : null;
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
          <img
            src={LOGO}
            alt="John Newman"
            width={1229}
            height={110}
            loading="lazy"
            className="h-auto w-[110px]"
          />
          <p className="label-caps">Social dashboard · updated daily</p>
        </div>
        {updated ? <p className="label-caps">Last updated {formatDay(updated, true)}</p> : null}
      </div>
    </footer>
  );
}
