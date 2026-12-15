import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DATA_BASE, IMAGE_BASE } from "@/config";
import { formatChange, formatDay, formatShort } from "@/lib/format";
import {
  DATA_FILES,
  audienceSummary,
  historySeries,
  igLast7Days,
  monthlyKpis,
  contentStats,
  contentThumbnailUrl,
  loadDataFile,
  latestHistoryDate,
  peakReach,
  topByViews,
  totalFollowers,
  type DataFileName,
} from "@/lib/dashboard";

function read(name: DataFileName): unknown {
  return JSON.parse(
    readFileSync(path.resolve(__dirname, `../../public/data/${name}.json`), "utf8"),
  );
}

describe("live repository data", () => {
  afterEach(() => vi.restoreAllMocks());

  it("fetches GitHub with a five-minute timestamp and no browser cache", async () => {
    vi.spyOn(Date, "now").mockReturnValue(1_799_000_123_456);
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify(read("metrics"))));
    expect(await loadDataFile("metrics")).toEqual(DATA_FILES.metrics.parse(read("metrics")).rows);
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(`${DATA_BASE}/metrics.json?t=1799000100000`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
  });

  it.each(["network", "http", "json", "schema"])(
    "falls back to bundled data on %s failure",
    async (failure) => {
      const fetchMock = vi.spyOn(globalThis, "fetch");
      if (failure === "network") fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
      else
        fetchMock.mockResolvedValueOnce(
          failure === "http"
            ? new Response("Unavailable", { status: 503 })
            : new Response(failure === "json" ? "not json" : JSON.stringify({ rows: [{}] })),
        );
      fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(read("metrics"))));
      expect(await loadDataFile("metrics")).toEqual(DATA_FILES.metrics.parse(read("metrics")).rows);
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(fetchMock.mock.calls[1]?.[0]).toMatch(/^\/data\/metrics\.json\?t=\d+$/);
      expect(fetchMock.mock.calls[1]?.[1]?.cache).toBe("no-store");
    },
  );

  it("reports failure when both remote and bundled data fail", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("Missing", { status: 404 }));
    await expect(loadDataFile("metrics")).rejects.toThrow(
      "metrics.json could not be loaded (HTTP 404)",
    );
  });

  it("loads local thumbnail paths from GitHub and preserves other URLs", () => {
    expect(contentThumbnailUrl("/images/new-post.jpg")).toBe(`${IMAGE_BASE}/images/new-post.jpg`);
    expect(contentThumbnailUrl("https://example.com/post.jpg")).toBe(
      "https://example.com/post.jpg",
    );
    expect(contentThumbnailUrl("/other/post.jpg")).toBe("/other/post.jpg");
  });
});

describe("number formatting", () => {
  it("formats short as in the brief", () => {
    expect(formatShort(1875017)).toBe("1.88M");
    expect(formatShort(517700)).toBe("517.7K");
    expect(formatShort(9748)).toBe("9,748");
    expect(formatShort(1834454624)).toBe("1.83B");
  });
  it("never shows 1000K or 1000M", () => {
    expect(formatShort(999_990)).toBe("1M");
    expect(formatShort(999_999_999)).toBe("1B");
  });
  it("formats days like 17 Nov", () => {
    expect(formatDay("2026-11-17")).toBe("17 Nov");
  });
});

describe("dashboard figures from the data files", () => {
  it("total followers is the sum of the four follower metrics", () => {
    expect(totalFollowers(DATA_FILES.metrics.parse(read("metrics")).rows)).toBe(
      2380000 + 1554064 + 495794 + 158000,
    );
  });
  it("finds the peak Instagram reach and its date", () => {
    expect(peakReach(DATA_FILES.ig_daily.parse(read("ig_daily")).rows)).toEqual({
      date: "2026-12-12",
      reach: 771570,
    });
  });
  it("sums the latest 7 days, counting null follows as 0", () => {
    expect(igLast7Days(DATA_FILES.ig_daily.parse(read("ig_daily")).rows)).toEqual({
      views: 3490648,
      follows: 9748,
    });
  });
  it("ranks top content by views and keeps six", () => {
    const top = topByViews(DATA_FILES.top_content.parse(read("top_content")).rows, 6);
    expect(top.map((r) => r.id)).toEqual([
      "ig-hard-to-craft",
      "ig-tml-thailand-carousel",
      "tt-hard-to-craft",
      "ig-tml-live-photo",
      "tt-gratitude",
      "ig-tml-stream-live",
    ]);
  });
  it("summarises the audience per platform", () => {
    const tt = audienceSummary(DATA_FILES.audience.parse(read("audience")).rows, "TikTok");
    expect(tt.countries.map((c) => c.label)).toEqual(["United Kingdom", "Mexico", "United States"]);
    expect(tt.age?.label).toBe("25–34");
    expect(tt.women).toBe(50);
  });
  it("builds one history point per existing date", () => {
    const series = historySeries(DATA_FILES.history.parse(read("history")).rows);
    expect(series.dates).toEqual(["2026-12-15"]);
    expect(series.platforms).toHaveLength(4);
    expect(latestHistoryDate(DATA_FILES.history.parse(read("history")).rows)).toBe("2026-12-15");
  });
});

describe("monthly dashboard rules", () => {
  it("uses the eight month-to-date values in the requested order", () => {
    const items = monthlyKpis(DATA_FILES.metrics.parse(read("metrics")).rows);
    expect(items.map((item) => [item.label, item.value])).toEqual([
      ["Instagram views", 3426872],
      ["Instagram accounts reached", 1600000],
      ["Instagram new follows", 11194],
      ["Instagram interactions", 191356],
      ["TikTok views", 549600],
      ["TikTok new followers", 5300],
      ["TikTok likes", 58600],
      ["Instagram link clicks", 30063],
    ]);
  });
  it("retains percentage changes and strips only the month wrapper", () => {
    const items = monthlyKpis(DATA_FILES.metrics.parse(read("metrics")).rows);
    expect(items[0]).toMatchObject({ change: 267.6, sub: "1–15 Dec" });
    expect(items[4]).toMatchObject({ change: 384.9, sub: "1–14 Dec" });
  });
  it("formats positive and negative percentage changes", () => {
    expect(formatChange(267.6)).toBe("↑ 267.6%");
    expect(formatChange(-12.3)).toBe("↓ 12.3%");
  });
  it("shows TikTok likes and comments when interactions is null", () => {
    const row = DATA_FILES.top_content
      .parse(read("top_content"))
      .rows.find((row) => row.id === "tt-hard-to-craft");
    expect(row).toBeDefined();
    expect(contentStats(row!)).toEqual([
      { label: "likes", value: 71000 },
      { label: "comments", value: 581 },
    ]);
  });
  it("keeps Instagram interaction stats instead of likes and comments", () => {
    const row = DATA_FILES.top_content
      .parse(read("top_content"))
      .rows.find((row) => row.id === "ig-hard-to-craft");
    expect(row).toBeDefined();
    expect(contentStats(row!)).toContainEqual({ label: "interactions", value: 134983 });
    expect(contentStats(row!).map((stat) => stat.label)).not.toContain("likes");
  });
});
