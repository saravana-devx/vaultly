import {
  Avatar,
  Icon,
  Rel,
  RowMenu,
  cn,
  iconButton,
  shortName,
  tableCell,
  tableRow,
} from "@/components/ui";
import type { Secret } from "../schemas";
import { AUTO_HIDE_MS, cSub, keyCell, taglink } from "./styles";

type Act = (s: Secret) => void;

// One secret in the folder table: key, masked value with reveal/copy, last update and the row menu.
export function SecretRow({
  s,
  shown,
  value,
  resolvedValue,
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
  s: Secret;
  shown: boolean;
  value?: string;
  resolvedValue?: string | null;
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
  return (
    <tr className={tableRow()}>
      <td className={tableCell()}>
        <div className={keyCell}>
          {s.key}
          {expiryBadge(s.expires_at)}
        </div>
        {s.comment && <div className={cSub}>{s.comment}</div>}
        {(s.tags || []).length > 0 && (
          <div className="mt-[3px]">
            {(s.tags || []).map((t) => (
              <button key={t} className={taglink} onClick={() => onTag(t)}>
                #{t}
              </button>
            ))}
          </div>
        )}
      </td>
      <td className={tableCell()}>
        <div className="group/vcell flex min-w-0 items-center gap-1">
          <span
            className={cn(
              "max-w-[340px] overflow-hidden font-mono text-[12.5px] tracking-[1.5px] text-ellipsis whitespace-nowrap text-muted",
              shown && "tracking-[0] text-accent",
            )}
          >
            {shown ? value : "••••••••••••"}
          </span>
          <span className="ml-1 inline-flex opacity-40 [transition:opacity_0.1s] group-focus-within/vcell:opacity-100 group-hover/row:opacity-100 touch:opacity-100">
            <button
              className={iconButton()}
              title={
                shown
                  ? "Hide value"
                  : `Reveal value (hides after ${AUTO_HIDE_MS / 1000} s)`
              }
              aria-label={shown ? "Hide value" : "Reveal value"}
              onClick={() => onReveal(s)}
            >
              <Icon name={shown ? "eyeoff" : "eye"} size={15} />
            </button>
            <button
              className={iconButton()}
              title="Copy value"
              aria-label="Copy value"
              onClick={() => onCopy(s)}
            >
              <Icon name="copy" size={15} />
            </button>
          </span>
        </div>
        {shown && resolvedValue && (
          <div
            className={cn(cSub, "font-mono")}
            title="Value after ${references} are resolved"
          >
            → {resolvedValue}
          </div>
        )}
      </td>
      <td className={tableCell()}>
        <div className="leading-[1.35] font-normal text-ink2">
          <Rel iso={s.updated_at} />{" "}
          <span className="text-muted">· v{s.version}</span>
        </div>
        <div className={cn(cSub, "flex items-center gap-1.5")}>
          <Avatar name={shortName(s.updated_by) || "?"} size={16} />
          {shortName(s.updated_by)}
        </div>
      </td>
      <td className={tableCell()}>
        <RowMenu
          items={[
            canWrite && {
              label: "Edit",
              icon: "pencil",
              run: () => onEdit(s),
            },
            {
              label: "Version history",
              icon: "history",
              run: () => onHistory(s),
            },
            canWrite &&
              !gated && {
                label: "Rotate value",
                icon: "rotate",
                run: () => onRotate(s),
              },
            canWrite && {
              label: gated ? "Request deletion" : "Delete",
              icon: "trash",
              danger: true,
              run: () => onDelete(s),
            },
          ]}
        />
      </td>
    </tr>
  );
}

const expCls =
  "ml-2.5 inline-block rounded-[5px] border border-line bg-bg2 px-[7px] align-[1px] [font:500_11.5px_var(--sans)] text-muted";

function expiryBadge(iso?: string | null) {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0)
    return (
      <span
        className={cn(expCls, "border-transparent bg-danger-soft text-danger")}
        title={new Date(iso).toLocaleString()}
      >
        Expired
      </span>
    );
  const days = Math.ceil(ms / 86400000);
  return (
    <span
      className={cn(
        expCls,
        days <= 7 && "border-transparent bg-warn-soft text-warn",
      )}
      title={new Date(iso).toLocaleString()}
    >
      {days <= 1 ? "Expires today" : `Expires in ${days}d`}
    </span>
  );
}
