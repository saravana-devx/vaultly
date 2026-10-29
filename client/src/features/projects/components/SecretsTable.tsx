import {
  EmptyRow,
  Icon,
  TableFoot,
  plural,
  scrollX,
  table,
  tableCell,
  tableHead,
  tableRow,
} from "@/components/ui";
import type { Secret } from "../schemas";
import { fname } from "./styles";
import { SecretRow } from "./SecretRow";

type Act = (s: Secret) => void;

// The folder listing: ".." and sub-folders first, then the secrets of the folder.
export function SecretsTable({
  path,
  setPath,
  tag,
  folders,
  rows,
  revealed,
  resolved,
  canWrite,
  gated,
  onTag,
  onReveal,
  onCopy,
  onEdit,
  onHistory,
  onRotate,
  onDelete,
}: {
  path: string;
  setPath: (path: string) => void;
  tag: string;
  folders: string[];
  rows: Secret[];
  revealed: Record<string, string>;
  resolved: Record<string, string | null | undefined>;
  canWrite: boolean;
  gated: boolean;
  onTag: (tag: string) => void;
  onReveal: Act;
  onCopy: Act;
  onEdit: Act;
  onHistory: Act;
  onRotate: Act;
  onDelete: Act;
}) {
  const parts = path.split("/").filter(Boolean);
  return (
    <div className={scrollX()}>
      <table className={table()}>
        <thead>
          <tr>
            <th className={tableHead()} style={{ width: "34%" }}>
              Key
            </th>
            <th className={tableHead()}>Value</th>
            <th className={tableHead()} style={{ width: 200 }}>
              Updated
            </th>
            <th className={tableHead()} style={{ width: 56 }} />
          </tr>
        </thead>
        <tbody>
          {path !== "/" && (
            <tr
              className={tableRow({
                clickable: true,
                className: "overflow-hidden [&>td]:h-11",
              })}
              onClick={() => setPath("/" + parts.slice(0, -1).join("/"))}
            >
              <td className={tableCell()} colSpan={4}>
                <div className={fname}>
                  <Icon name="folder" size={16} />
                  ..
                </div>
              </td>
            </tr>
          )}
          {folders.map((f) => (
            <tr
              key={f}
              className={tableRow({
                clickable: true,
                className: "overflow-hidden [&>td]:h-11",
              })}
              onClick={() => setPath(`${path === "/" ? "" : path}/${f}`)}
            >
              <td className={tableCell()} colSpan={3}>
                <div className={fname}>
                  <Icon name="folder" size={16} />
                  {f}
                </div>
              </td>
              <td
                className={tableCell({
                  className: "text-right text-muted",
                })}
              >
                <Icon name="right" size={15} />
              </td>
            </tr>
          ))}
          {rows.map((s) => (
            <SecretRow
              key={s.id}
              s={s}
              shown={revealed[s.id] !== undefined}
              value={revealed[s.id]}
              resolvedValue={resolved[s.id]}
              canWrite={canWrite}
              gated={gated}
              onTag={onTag}
              onReveal={onReveal}
              onCopy={onCopy}
              onEdit={onEdit}
              onHistory={onHistory}
              onRotate={onRotate}
              onDelete={onDelete}
            />
          ))}
          {!folders.length && !rows.length && (
            <EmptyRow
              cols={4}
              icon="key2"
              title={tag ? `No secrets tagged #${tag}` : "No secrets here yet"}
              hint={
                tag
                  ? "Clear the tag filter to see everything in this folder."
                  : "Add one, or import a .env file."
              }
            />
          )}
        </tbody>
      </table>
      <TableFoot>
        {plural(rows.length, "secret")}
        {folders.length > 0 && ` · ${plural(folders.length, "folder")}`}
      </TableFoot>
    </div>
  );
}
