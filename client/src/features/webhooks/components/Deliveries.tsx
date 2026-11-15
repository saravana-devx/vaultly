import {
  Modal,
  Rel,
  StateDot,
  button,
  cn,
  modalActions,
  table,
  tableCell,
  tableHead,
  tableRow,
} from "@/components/ui";
import { cellSub } from "./styles";
import { useQuery } from "@tanstack/react-query";
import { listDeliveries } from "../api";
import type { Webhook } from "../schemas";

export function Deliveries({
  pid,
  hook,
  onClose,
}: {
  pid: string;
  hook: Webhook;
  onClose: (...args: any[]) => void;
}) {
  const { data: rows = null } = useQuery({
    queryKey: [`/projects/${pid}/webhooks/${hook.id}/deliveries`],
    queryFn: () => listDeliveries(pid, hook.id),
  });
  return (
    <Modal title={`Deliveries · ${hook.name}`} onClose={onClose} wide>
      <table className={table()}>
        <thead>
          <tr>
            <th className={tableHead()}>Event</th>
            <th className={tableHead()}>Result</th>
            <th className={tableHead()}>Tries</th>
            <th className={tableHead()}>Time</th>
            <th className={tableHead()}>When</th>
          </tr>
        </thead>
        <tbody>
          {(rows || []).map((d, i) => (
            <tr className={tableRow()} key={i}>
              <td
                className={tableCell({ className: "font-mono" })}
                style={{ fontSize: 12.5 }}
              >
                {d.action}
              </td>
              <td className={tableCell()}>
                <StateDot tone={d.error ? "bad" : "ok"}>
                  {d.status || "No response"}
                </StateDot>
                {d.error && (
                  <div className={cn(cellSub, "text-danger")}>{d.error}</div>
                )}
              </td>
              <td className={tableCell({ className: "text-muted" })}>
                {d.attempts}
              </td>
              <td className={tableCell({ className: "text-muted" })}>
                {d.duration_ms} ms
              </td>
              <td className={tableCell({ className: "text-muted" })}>
                <Rel iso={d.at} />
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
                Nothing sent yet.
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
