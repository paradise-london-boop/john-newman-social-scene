import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { formatChange, formatShort } from "@/lib/format";

export function Section({
  title,
  caps = true,
  children,
  className,
}: {
  title: string;
  caps?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("border-t border-border py-10 sm:py-14", className)}>
      <h2
        className={
          caps
            ? "label-caps mb-6 text-[0.8125rem] text-foreground sm:mb-8"
            : "mb-6 text-xl font-bold text-bright sm:mb-8 sm:text-2xl"
        }
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

export type Kpi = { label: string; value: number | null; sub?: string; change?: number | null };

/** Hairline-divided grid of big numbers. */
export function KpiGrid({
  items,
  tone = "background",
  columns = 5,
}: {
  items: Kpi[];
  tone?: "background" | "panel";
  columns?: 4 | 5;
}) {
  const odd = items.length % 2 === 1;
  return (
    <dl
      className={cn(
        "grid grid-cols-2 gap-px border border-border bg-border",
        columns === 4 ? "lg:grid-cols-4" : "lg:grid-cols-5",
      )}
    >
      {items.map((item, i) => (
        <div
          key={`${item.label}|${item.sub ?? ""}`}
          className={cn(
            "flex min-w-0 flex-col gap-2 p-4 sm:p-5",
            tone === "panel" ? "bg-panel" : "bg-background",
            odd && i === 0 && "col-span-2 lg:col-span-1",
          )}
        >
          <dt className="label-caps">{item.label}</dt>
          <dd className="text-[2rem] leading-none font-bold tracking-tight text-bright tabular-nums sm:text-4xl xl:text-5xl">
            {formatShort(item.value)}
          </dd>
          {item.sub || item.change != null ? (
            <dd className="text-xs text-muted-foreground tabular-nums">
              {item.change != null ? (
                <>
                  <span className={item.change < 0 ? "text-destructive" : "text-positive"}>
                    {formatChange(item.change)}
                  </span>
                  {item.sub ? " · " : ""}
                </>
              ) : null}
              {item.sub}
            </dd>
          ) : null}
        </div>
      ))}
    </dl>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return <p className="mt-4 max-w-3xl text-xs leading-relaxed text-muted-foreground">{children}</p>;
}
