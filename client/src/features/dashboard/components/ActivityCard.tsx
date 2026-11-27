import type { Row } from "@/lib/types";
import { Icon, seg, segButton } from "@/components/ui";
import { cn } from "@/lib/cn";
import { Chart } from "../components/ActivityChart";
import { tile } from "../components/styles";
import { card, cardHead, cardTitle } from "./styles";

const sideStat = "flex flex-col justify-center gap-2.5 px-[26px] py-[22px]";

const sideStatTop = "flex items-center gap-[11px] text-[13.5px] text-ink2";

const sideStatValue =
  "text-[30px] leading-none font-semibold tracking-[-0.035em] tabular-nums";

// Activity chart with the 7d / 14d switch and the side stats.
export function ActivityCard({
  stats,
  range,
  setRange,
  attention,
  series,
  total,
}: {
  stats: Row | null;
  range: number;
  setRange: (r: number) => void;
  attention: Row[];
  series: Row[] | null;
  total: number | undefined;
}) {
  return (
    <section className={card}>
      <div className={cardHead}>
        <div className={cardTitle}>
          <i className={tile()}>
            <Icon name="pulse" size={16} />
          </i>
          Activity{" "}
          <span className="text-[12.5px] font-normal text-muted">
            {total != null ? `${total.toLocaleString()} events` : ""}
          </span>
        </div>
        <div className={seg()}>
          {[7, 14].map((r) => (
            <button
              key={r}
              className={segButton({ on: range === r, size: "sm" })}
              onClick={() => setRange(r)}
            >
              {r}d
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_290px] border-t border-line max-[1100px]:grid-cols-[1fr]">
        <div className="flex flex-col px-6 pt-5 pb-[22px]">
          {series ? <Chart data={series} /> : <div style={{ height: 210 }} />}
        </div>
        <div className="grid grid-rows-[1fr_1fr] border-l border-line max-[1100px]:grid-cols-[1fr_1fr] max-[1100px]:grid-rows-none max-[1100px]:border-t max-[1100px]:border-l-0">
          <div className={sideStat}>
            <div className={sideStatTop}>
              <i className={tile("dark")}>
                <Icon name="log" size={16} />
              </i>
              Events · 24h
            </div>
            <div className={sideStatValue}>{stats?.events_24h ?? "–"}</div>
            <div className="text-[12.5px] text-muted">
              {stats
                ? `${stats.activity.reduce((a: any, d: any) => a + d.count, 0).toLocaleString()} in the last 14 days`
                : " "}
            </div>
          </div>
          <div
            className={cn(
              sideStat,
              "border-t border-line max-[1100px]:border-t-0 max-[1100px]:border-l",
            )}
          >
            <div className={sideStatTop}>
              <i className={tile(attention.length ? "warn" : "accent")}>
                <Icon name={attention.length ? "alert" : "check"} size={16} />
              </i>
              Needs attention
            </div>
            <div className={sideStatValue}>
              {stats?.attention ? attention.length : "–"}
            </div>
            <div className="text-[12.5px] text-muted">
              {stats?.attention
                ? attention.length
                  ? "expiring tokens and secrets"
                  : "everything is healthy"
                : "visible to admins"}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
