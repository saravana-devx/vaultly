import {
  EmptyRow,
  EnvTag,
  Rel,
  TableFoot,
  plural,
  scrollX,
  table,
  tableCell,
  tableHead,
  tableRow,
} from "@/components/ui";
import type { SecretSearchResult } from "../schemas";
import { cSub, keyCell, taglink } from "./styles";

// Results of the cross-environment key search; a click jumps to the secret's folder.
export function SearchResults({
  found,
  q,
  onJump,
}: {
  found: SecretSearchResult[] | null;
  q: string;
  onJump: (r: SecretSearchResult) => void;
}) {
  return (
    <div className={scrollX()}>
      <table className={table()}>
        <thead>
          <tr>
            <th className={tableHead()} style={{ width: "34%" }}>
              Key
            </th>
            <th className={tableHead()}>Location</th>
            <th className={tableHead()}>Tags</th>
            <th className={tableHead()} style={{ width: 150 }}>
              Updated
            </th>
          </tr>
        </thead>
        <tbody>
          {(found || []).map((r) => (
            <tr
              key={r.id}
              className={tableRow({
                clickable: true,
                className: "overflow-hidden",
              })}
              onClick={() => onJump(r)}
            >
              <td className={tableCell()}>
                <div className={keyCell}>{r.key}</div>
                {r.comment && <div className={cSub}>{r.comment}</div>}
              </td>
              <td className={tableCell()}>
                <div className="flex items-center gap-2">
                  <EnvTag slug={r.env} />
                  <span className="font-mono text-[12.5px] text-muted">
                    {r.path}
                  </span>
                </div>
              </td>
              <td className={tableCell()}>
                {(r.tags || []).map((t) => (
                  <span key={t} className={taglink}>
                    #{t}
                  </span>
                ))}
              </td>
              <td className={tableCell({ className: "text-muted" })}>
                <Rel iso={r.updated_at} />
              </td>
            </tr>
          ))}
          {found && !found.length && (
            <EmptyRow
              cols={4}
              icon="search"
              title="No matches"
              hint={`Nothing matches “${q}” in any environment you can access.`}
            />
          )}
        </tbody>
      </table>
      {found && <TableFoot>{plural(found.length, "result")}</TableFoot>}
    </div>
  );
}
