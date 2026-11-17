import { listVersions, rollbackSecret } from "../api";
import type { Secret } from "../schemas";
import {
  Modal,
  ask,
  button,
  modalActions,
  table,
  tableCell,
  tableHead,
  tableRow,
  Rel,
} from "@/components/ui";
import { useQuery } from "@tanstack/react-query";

export function History({
  pid,
  secret,
  canWrite,
  onClose,
  onChanged,
}: {
  pid: string;
  secret: Secret;
  canWrite: boolean;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { data: rows = [], refetch: load } = useQuery({
    queryKey: [`/projects/${pid}/secrets/${secret.id}/versions`],
    queryFn: () => listVersions(pid, secret.id),
  });
  return (
    <Modal title={`History · ${secret.key}`} onClose={onClose} wide>
      <table className={table()}>
        <thead>
          <tr>
            <th className={tableHead()}>Ver</th>
            <th className={tableHead()}>Action</th>
            <th className={tableHead()}>By</th>
            <th className={tableHead()}>When</th>
            <th className={tableHead()} />
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.version} className={tableRow()}>
              <td className={tableCell()}>v{r.version}</td>
              <td
                className={tableCell({
                  className: "leading-[1.35] font-normal text-ink2 capitalize",
                })}
              >
                {r.action}
              </td>
              <td
                className={tableCell({ className: "text-[13px] text-muted" })}
              >
                {r.actor}
              </td>
              <td className={tableCell({ className: "text-muted" })}>
                <Rel iso={r.at} />
              </td>
              <td className={tableCell()}>
                {canWrite && i > 0 && (
                  <button
                    className={button({ size: "sm" })}
                    onClick={async () => {
                      if (
                        await ask(`Restore v${r.version} as a new version?`, {
                          confirm: "Restore",
                        })
                      ) {
                        await rollbackSecret(pid, secret.id, r.version);
                        load();
                        onChanged();
                      }
                    }}
                  >
                    Restore
                  </button>
                )}
              </td>
            </tr>
          ))}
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
