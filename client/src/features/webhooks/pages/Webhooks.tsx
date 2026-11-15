import type { Row } from "@/lib/types";
import { useState } from "react";
import {
  Icon,
  Modal,
  copy,
  ask,
  toast,
  EmptyRow,
  Rel,
  RowMenu,
  StateDot,
  TableFoot,
  plural,
  bar,
  button,
  cn,
  modalActions,
  scrollX,
  table,
  tableCell,
  tableHead,
  tableRow,
  tokenbox,
} from "@/components/ui";
import { AddWebhook } from "../components/AddWebhook";
import { alert, cellSub } from "../components/styles";
import { Deliveries } from "../components/Deliveries";
import { useQuery } from "@tanstack/react-query";
import {
  deleteWebhook,
  listWebhooks,
  setWebhookActive,
  testWebhook,
} from "../api";
import type { Webhook } from "../schemas";

const cellMain = "font-medium leading-[1.35] text-ink";

export default function Webhooks({ project }: { project: Row }) {
  const pid = project.id;
  const [open, setOpen] = useState(false);
  const [created, setCreated] = useState<string | null>(null);
  const [deliveries, setDeliveries] = useState<Webhook | null>(null);
  const { data: list = null, refetch: load } = useQuery({
    queryKey: [`/projects/${pid}/webhooks`],
    queryFn: () => listWebhooks(pid),
  });

  const test = async (w: Webhook) => {
    const r = await testWebhook(pid, w.id);
    toast(
      r.error
        ? `Failed: ${r.error}`
        : `Delivered in ${r.duration_ms} ms (HTTP ${r.status})`,
    );
    load();
  };
  return (
    <>
      <div className={cn(bar, "pt-[18px]")}>
        <div className="text-muted" style={{ flex: 1 }}>
          Get an HTTP POST when something changes. Payloads are signed and never
          include secret values.
        </div>
        <button
          className={button({ variant: "primary" })}
          onClick={() => setOpen(true)}
        >
          <Icon name="plus" size={15} /> Add webhook
        </button>
      </div>
      <div className={scrollX()}>
        <table className={table()}>
          <thead>
            <tr>
              <th className={tableHead()}>Webhook</th>
              <th className={tableHead()}>Events</th>
              <th className={tableHead()}>Status</th>
              <th className={tableHead()}>Last delivery</th>
              <th className={tableHead()} style={{ width: 56 }} />
            </tr>
          </thead>
          <tbody>
            {(list || []).map((w) => (
              <tr className={tableRow()} key={w.id}>
                <td
                  className={tableCell()}
                  style={{ opacity: w.active ? 1 : 0.6 }}
                >
                  <div className={cellMain}>{w.name}</div>
                  <div
                    className={cn(cellSub, "max-w-[300px] truncate font-mono")}
                  >
                    {w.url}
                  </div>
                </td>
                <td
                  className={tableCell({ className: "font-mono text-muted" })}
                  style={{ fontSize: 12 }}
                >
                  {w.events.join(", ")}
                </td>
                <td className={tableCell()}>
                  <StateDot tone={w.active ? "ok" : "idle"}>
                    {w.active ? "Active" : "Paused"}
                  </StateDot>
                </td>
                <td className={tableCell()}>
                  {w.last_delivery_at ? (
                    <>
                      <StateDot
                        tone={
                          (w.last_status ?? 0) >= 200 &&
                          (w.last_status ?? 0) < 300
                            ? "ok"
                            : "bad"
                        }
                      >
                        {w.last_status || "Failed"}
                      </StateDot>
                      <div className={cellSub}>
                        <Rel iso={w.last_delivery_at} />
                        {w.last_error && (
                          <span className="text-danger" title={w.last_error}>
                            {" "}
                            · {w.last_error}
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    <span className="text-muted">No deliveries yet</span>
                  )}
                </td>
                <td className={tableCell()}>
                  <RowMenu
                    items={[
                      {
                        label: "Send test event",
                        icon: "rotate",
                        run: () => test(w),
                      },
                      {
                        label: "Recent deliveries",
                        icon: "history",
                        run: () => setDeliveries(w),
                      },
                      {
                        label: w.active ? "Pause" : "Resume",
                        icon: w.active ? "eyeoff" : "eye",
                        run: async () => {
                          await setWebhookActive(pid, w.id, !w.active);
                          load();
                        },
                      },
                      {
                        label: "Delete",
                        icon: "trash",
                        danger: true,
                        run: async () => {
                          if (
                            await ask(`Delete ${w.name}?`, {
                              confirm: "Delete",
                              danger: true,
                            })
                          ) {
                            await deleteWebhook(pid, w.id);
                            load();
                          }
                        },
                      },
                    ]}
                  />
                </td>
              </tr>
            ))}
            {list && !list.length && (
              <EmptyRow
                cols={5}
                icon="log"
                title="No webhooks yet"
                hint="Add an endpoint to be notified when something changes."
              />
            )}
          </tbody>
        </table>
        <TableFoot>{plural((list || []).length, "webhook")}</TableFoot>
      </div>
      <p className="text-muted" style={{ fontSize: 13, marginTop: 14 }}>
        Verify with <span className="font-mono">X-Vaultly-Signature</span> ={" "}
        <span className="font-mono">
          v1=HMAC_SHA256(secret, timestamp + "." + body)
        </span>
        . Failed deliveries are retried twice.
      </p>
      {open && (
        <AddWebhook
          pid={pid}
          onClose={() => setOpen(false)}
          onDone={(secret: string) => {
            setOpen(false);
            setCreated(secret);
            load();
          }}
        />
      )}
      {created && (
        <Modal title="Webhook created" onClose={() => setCreated(null)}>
          <div className={alert(true)}>
            Copy the signing secret now — it won’t be shown again.
          </div>
          <div className={tokenbox}>{created}</div>
          <div className={modalActions}>
            <button
              className={button()}
              onClick={async () => copy(created, "Copied")}
            >
              Copy
            </button>
            <button
              className={button({ variant: "primary" })}
              onClick={() => setCreated(null)}
            >
              Done
            </button>
          </div>
        </Modal>
      )}
      {deliveries && (
        <Deliveries
          pid={pid}
          hook={deliveries}
          onClose={() => setDeliveries(null)}
        />
      )}
    </>
  );
}
