import {
  Modal,
  ago,
  toast,
  StateDot,
  button,
  cn,
  modalActions,
  table,
  tableCell,
  tableHead,
  tableRow,
} from "@/components/ui";
import { cellSub, left } from "./styles";
import { useQuery } from "@tanstack/react-query";
import { listLeases, revokeLease } from "../api";
import type { DynamicConfig } from "../schemas";

export function Leases({
  pid,
  cfg,
  onClose,
}: {
  pid: string;
  cfg: DynamicConfig;
  onClose: (...args: any[]) => void;
}) {
  const { data: rows = null, refetch: load } = useQuery({
    queryKey: [`/projects/${pid}/dynamic/${cfg.id}/leases`],
    queryFn: () => listLeases(pid, cfg.id),
  });
  return (
    <Modal title={`Leases · ${cfg.name}`} onClose={onClose} wide>
      <table className={table()}>
        <thead>
          <tr>
            <th className={tableHead()}>Role</th>
            <th className={tableHead()}>State</th>
            <th className={tableHead()}>Created by</th>
            <th className={tableHead()}>Expires</th>
            <th className={tableHead()} />
          </tr>
        </thead>
        <tbody>
          {(rows || []).map((l) => (
            <tr className={tableRow()} key={l.id}>
              <td
                className={tableCell({ className: "font-mono" })}
                style={{ fontSize: 12.5 }}
              >
                {l.username}
              </td>
              <td className={tableCell()}>
                <StateDot
                  tone={
                    l.state === "active"
                      ? "ok"
                      : l.state === "revoked"
                        ? "idle"
                        : "warn"
                  }
                >
                  {l.state[0].toUpperCase() + l.state.slice(1)}
                </StateDot>
                {l.revoke_error && (
                  <div
                    className={cn(cellSub, "text-danger")}
                    title={l.revoke_error}
                  >
                    revoke failed
                  </div>
                )}
              </td>
              <td
                className={tableCell({ className: "text-muted" })}
                style={{ fontSize: 13 }}
              >
                {l.created_by}
              </td>
              <td className={tableCell({ className: "text-muted" })}>
                {l.state === "active"
                  ? left(l.expires_at)
                  : ago(l.revoked_at || l.expires_at)}
              </td>
              <td className={tableCell()} style={{ textAlign: "right" }}>
                {l.state !== "revoked" && (
                  <button
                    className={button({
                      size: "sm",
                      variant: "ghost",
                      className:
                        "text-danger hover:border-transparent hover:bg-transparent",
                    })}
                    onClick={async () => {
                      try {
                        await revokeLease(pid, cfg.id, l.id);
                        load();
                      } catch (e) {
                        toast(e.message);
                      }
                    }}
                  >
                    Revoke now
                  </button>
                )}
              </td>
            </tr>
          ))}
          {rows && !rows.length && (
            <tr className={tableRow()}>
              <td
                colSpan={5}
                className={tableCell({ className: "text-muted" })}
                style={{ textAlign: "center", padding: 32 }}
              >
                No credentials generated yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <div className={modalActions}>
        <button className={button()} onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}
