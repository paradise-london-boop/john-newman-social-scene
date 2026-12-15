const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const UNITS: ReadonlyArray<{ div: number; suffix: string; decimals: number }> = [
  { div: 1e3, suffix: "K", decimals: 1 },
  { div: 1e6, suffix: "M", decimals: 2 },
  { div: 1e9, suffix: "B", decimals: 2 },
];

/** 9,748 · 517.7K · 1.88M · 1.83B */
export function formatShort(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  if (abs < 10_000) return Math.round(value).toLocaleString("en-US");
  const sign = value < 0 ? "-" : "";
  for (const [i, unit] of UNITS.entries()) {
    const scaled = Number((abs / unit.div).toFixed(unit.decimals));
    if (scaled < 1000 || i === UNITS.length - 1) {
      return `${sign}${scaled.toLocaleString("en-US", { maximumFractionDigits: unit.decimals })}${unit.suffix}`;
    }
  }
  return String(value);
}

/** "2026-11-17" -> "17 Nov" (no timezone maths: the string is the date). */
export function formatDay(iso: string, withYear = false): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return iso;
  const month = MONTHS[Number(match[2]) - 1];
  if (!month) return iso;
  const day = `${Number(match[3])} ${month}`;
  return withYear ? `${day} ${match[1]}` : day;
}

export function formatPercent(share: number): string {
  return `${Number(share.toFixed(1))}%`;
}

export function formatChange(value: number): string {
  return `${value < 0 ? "↓" : "↑"} ${Math.abs(value)}%`;
}
