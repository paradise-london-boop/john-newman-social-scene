import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { formatDay, formatShort } from "@/lib/format";
import {
  DATA_FILES,
  audienceSummary,
  historySeries,
  igLast7Days,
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
      "ig-beats-for-love",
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
