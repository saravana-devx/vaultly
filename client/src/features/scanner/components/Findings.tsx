import {
  Icon,
  badge,
  cn,
  panel,
  plural,
  scrollX,
  table,
  tableCell,
  tableHead,
  tableRow,
} from "@/components/ui";
import type { Finding, ScanResult } from "../schemas";

const TONE = { high: "danger", medium: "warn", low: "info" } as const;

const summary = ({ counts }: ScanResult) =>
  (["high", "medium", "low"] as const)
    .filter((s) => counts[s] > 0)
    .map((s) => `${counts[s]} ${s}`)
    .join(", ");

function FindingRow({ f }: { f: Finding }) {
  return (
    <tr className={tableRow()}>
      <td className={tableCell({ className: "text-muted tabular-nums" })}>
        {f.line}
      </td>
      <td className={tableCell()}>
        <span
          className={badge({ tone: TONE[f.severity], className: "font-app" })}
        >
          {f.severity}
        </span>
      </td>
      <td className={tableCell()}>
        <div className="font-medium text-ink">{f.type}</div>
        <div className="font-mono text-[12.5px] text-muted">{f.preview}</div>
      </td>
      <td
        className={tableCell({
          className: "text-left! text-[13px] leading-[1.5] text-ink2",
        })}
      >
        {f.fix}
      </td>
    </tr>
  );
}

/** What a scan found. Values are masked by the server, so there is nothing here to hide. */
export function Findings({
  name,
  result,
}: {
  name: string;
  result: ScanResult;
}) {
  const total = result.counts.high + result.counts.medium + result.counts.low;
  return (
    <section aria-label="Scan result" className="grid gap-3">
      <div
        role="status"
        className={cn(panel, "flex items-center gap-3 px-5 py-4")}
      >
        <span
          className={cn(
            "grid size-9 flex-none place-items-center rounded-full",
            result.counts.high
              ? "bg-danger-soft text-danger"
              : total
                ? "bg-warn-soft text-warn"
                : "bg-accent-soft text-accent",
          )}
        >
          <Icon name={total ? "alert" : "shield"} size={17} />
        </span>
        <div className="min-w-0">
          <b className="text-[14.5px] font-semibold wrap-anywhere">
            {total
              ? `${plural(total, "possible secret")} in ${name}`
              : `No secrets found in ${name}`}
          </b>
          <p className="text-[13px] leading-[1.5] text-muted">
            {total
              ? `${summary(result)}. Treat a real secret as leaked if this file was shared: rotate it first.`
              : "No scanner finds everything, so still have a look yourself."}
            {result.ignored > 0 &&
              ` ${plural(result.ignored, "line")} skipped because of an ignore comment.`}
          </p>
        </div>
      </div>

      {result.risk_summary && (
        <div className={cn(panel, "px-5 py-4")}>
          <b className="flex items-center gap-2 text-[13.5px] font-semibold">
            <Icon name="sparkles" size={15} className="text-accent" /> What this
            means
          </b>
          <p className="mt-1 text-[13.5px] leading-[1.6] text-ink2">
            {result.risk_summary}
          </p>
          <p className="mt-1 text-[12px] text-muted">
            Written by an AI that got only the types and counts above.
          </p>
        </div>
      )}

      {total > 0 && (
        <div className={scrollX()}>
          <table className={table({ className: "min-w-[680px]" })}>
            <thead>
              <tr>
                <th className={tableHead({ className: "w-[70px]" })}>Line</th>
                <th className={tableHead({ className: "w-[100px]" })}>
                  Severity
                </th>
                <th className={tableHead({ className: "w-[240px]" })}>Found</th>
                <th className={tableHead()}>What to do</th>
              </tr>
            </thead>
            <tbody>
              {result.findings.map((f, i) => (
                <FindingRow key={i} f={f} />
              ))}
            </tbody>
          </table>
          {result.truncated && (
            <p className="px-4 py-3 text-[12.5px] text-muted">
              Only the first {result.findings.length} are listed. Fix these and
              scan again.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
