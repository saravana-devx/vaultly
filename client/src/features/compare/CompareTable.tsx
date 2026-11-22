import {
  EmptyRow,
  EnvTag,
  TableFoot,
  cn,
  plural,
  scrollX,
  table,
  tableCell,
  tableHead,
  tableRow,
} from "@/components/ui";
import type { CompareResult, CompareRow } from "./schemas";

const LETTERS = "ABCDEFGHIJ";

// Variant letters: the first three values get their own colour, the rest stay neutral.
const VARIANT_TONE = [
  "bg-accent-soft text-accent",
  "bg-warn-soft text-warn",
  "bg-info-soft text-info",
];
const variantCls =
  "inline-grid size-6 place-items-center rounded-[6px] bg-bg2 [font:600_12px_var(--mono)] text-ink2";
const STATUS_TONE: Record<string, string> = {
  missing: "text-danger",
  differs: "text-warn",
  same: "text-muted",
};

export function CompareTable({
  data,
  rows,
  cols,
}: {
  data: CompareResult;
  rows: CompareRow[];
  cols: number;
}) {
  return (
    <div className={scrollX()}>
      <table className={table()}>
        <thead>
          <tr>
            <th className={tableHead()} style={{ width: "32%" }}>
              Key
            </th>
            {data.envs.map((e) => (
              <th className={tableHead()} key={e}>
                <EnvTag slug={e} />
              </th>
            ))}
            <th className={tableHead()}>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.path + r.key} className={tableRow()}>
              <td
                className={tableCell({
                  className: "font-mono leading-[1.35] font-medium text-ink",
                })}
              >
                {r.path !== "/" && (
                  <span className="text-muted">{r.path}/</span>
                )}
                {r.key}
              </td>
              {data.envs.map((e) => (
                <td className={tableCell()} key={e}>
                  {e in r.variant ? (
                    <span
                      className={cn(variantCls, VARIANT_TONE[r.variant[e]])}
                      title={`Value ${LETTERS[r.variant[e]]}`}
                    >
                      {LETTERS[r.variant[e]] || "?"}
                    </span>
                  ) : (
                    <span
                      className={cn(variantCls, "bg-danger-soft text-danger")}
                      title="Missing"
                    >
                      —
                    </span>
                  )}
                </td>
              ))}
              <td className={tableCell()}>
                <span
                  className={cn(
                    "text-[12.5px] font-medium",
                    STATUS_TONE[r.status],
                  )}
                >
                  {r.status === "missing"
                    ? "Missing"
                    : r.status === "differs"
                      ? "Differs"
                      : "Same"}
                </span>
              </td>
            </tr>
          ))}
          {!rows.length && (
            <EmptyRow
              cols={cols}
              icon="check"
              title={data.rows.length ? "No differences" : "No secrets here"}
              hint={
                data.rows.length
                  ? `Every key under ${data.path} matches across these environments.`
                  : "Try another folder."
              }
            />
          )}
        </tbody>
      </table>
      <TableFoot
        right={
          <span className="text-muted">
            Same letter = same value. Values are compared on the server and
            never sent.
          </span>
        }
      >
        {plural(rows.length, "key")}
      </TableFoot>
    </div>
  );
}
