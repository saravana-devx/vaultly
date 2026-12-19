import {
  cap,
  cn,
  scrollX,
  table,
  tableCell,
  tableHead,
  tableRow,
} from "@/components/ui";
import type { Report } from "../schemas";

const shown = (column: string, v: unknown) =>
  typeof v !== "number"
    ? String(v ?? "")
    : column === "revenue"
      ? `$${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
      : v.toLocaleString();

// The rows the report returned, with the columns the query gave them.
export function ReportTable({ rows }: { rows: Report["rows"] }) {
  if (!rows.length) return null;
  const columns = Object.keys(rows[0]);
  const align = (c: string) =>
    typeof rows[0][c] === "number" ? "text-right tabular-nums" : "text-left";
  return (
    <div className={scrollX()}>
      <table className={table()}>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c} className={tableHead({ className: align(c) })}>
                {cap(c)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className={tableRow()}>
              {columns.map((c) => (
                <td
                  key={c}
                  className={tableCell({ className: cn("h-10", align(c)) })}
                >
                  {shown(c, r[c])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
