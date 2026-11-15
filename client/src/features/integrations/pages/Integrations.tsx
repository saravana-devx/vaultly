import type { Row } from "@/lib/types";
import { useState } from "react";
import {
  Icon,
  ask,
  toast,
  EmptyRow,
  EnvTag,
  Rel,
  RowMenu,
  StateDot,
  TableFoot,
  plural,
  bar,
  button,
  cn,
  scrollX,
  table,
  tableCell,
  tableHead,
  tableRow,
  toggle,
} from "@/components/ui";
import { PROVIDERS } from "../components/styles";
import { AddIntegration } from "../components/AddIntegration";
import { useQuery } from "@tanstack/react-query";
import {
  deleteIntegration,
  listIntegrations,
  setAutoSync,
  syncIntegration,
} from "../api";
import type { Integration } from "../schemas";

const cellMain = "font-medium leading-[1.35] text-ink";

const cellSub = "mt-[2px] text-[12.5px] leading-[1.4] text-muted";

const stateLine = "flex items-center gap-2";

export default function Integrations({ project }: { project: Row }) {
  const pid = project.id;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState("");
  const { data: list = null, refetch: load } = useQuery({
    queryKey: [`/projects/${pid}/integrations`],
    queryFn: () => listIntegrations(pid),
  });

  const sync = async (i: Integration) => {
    setBusy(i.id);
    try {
      const r = await syncIntegration(pid, i.id);
      toast(
        `Pushed ${r.pushed} secret${r.pushed === 1 ? "" : "s"}${r.skipped?.length ? `, skipped ${r.skipped.length}` : ""}`,
      );
    } catch (e) {
      toast(e.message);
    }
    setBusy("");
    load();
  };

  return (
    <>
      <div className={cn(bar, "pt-[18px]")}>
        <div className="text-muted" style={{ flex: 1 }}>
          Push secrets to the platforms that run your code. Credentials are
          encrypted at rest and never shown again.
        </div>
        <button
          className={button({ variant: "primary" })}
          onClick={() => setOpen(true)}
        >
          <Icon name="plus" size={15} /> Add integration
        </button>
      </div>
      <div className={scrollX()}>
        <table className={table()}>
          <thead>
            <tr>
              <th className={tableHead()}>Integration</th>
              <th className={tableHead()}>Source</th>
              <th className={tableHead()}>Destination</th>
              <th className={tableHead()}>Auto-sync</th>
              <th className={tableHead()}>Last sync</th>
              <th className={tableHead()} style={{ width: 190 }} />
            </tr>
          </thead>
          <tbody>
            {(list || []).map((i) => (
              <tr className={tableRow()} key={i.id}>
                <td className={tableCell()}>
                  <div className={cellMain}>{i.name}</div>
                  <div className={cellSub}>{PROVIDERS[i.provider]?.name}</div>
                </td>
                <td className={tableCell()}>
                  <div className={stateLine}>
                    <EnvTag slug={i.env} />
                    <span
                      className="font-mono text-muted"
                      style={{ fontSize: 12.5 }}
                    >
                      {i.path}
                    </span>
                  </div>
                </td>
                <td
                  className={tableCell({ className: "font-mono text-muted" })}
                  style={{ fontSize: 12.5 }}
                >
                  {i.config.repo || i.config.project_id || "—"}
                  {i.config.environment ? ` · ${i.config.environment}` : ""}
                </td>
                <td className={tableCell()}>
                  <label className={toggle}>
                    <input
                      type="checkbox"
                      checked={i.auto_sync}
                      aria-label={`Auto-sync ${i.name}`}
                      onChange={async (e) => {
                        await setAutoSync(pid, i.id, e.target.checked);
                        load();
                      }}
                    />
                    <i />
                  </label>
                </td>
                <td className={tableCell()}>
                  {i.last_synced_at ? (
                    <>
                      <StateDot tone={i.last_status === "ok" ? "ok" : "bad"}>
                        {i.last_status === "ok" ? "Synced" : "Failed"}
                      </StateDot>
                      <div className={cellSub}>
                        <Rel iso={i.last_synced_at} />
                        {i.last_error && (
                          <span className="text-danger" title={i.last_error}>
                            {" "}
                            · {i.last_error}
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    <span className="text-muted">Never</span>
                  )}
                </td>
                <td className={tableCell()}>
                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                      justifyContent: "flex-end",
                      alignItems: "center",
                    }}
                  >
                    <button
                      className={button({ size: "sm" })}
                      disabled={busy === i.id}
                      onClick={() => sync(i)}
                    >
                      {busy === i.id ? "Syncing…" : "Sync now"}
                    </button>
                    <RowMenu
                      items={[
                        {
                          label: "Remove integration",
                          icon: "trash",
                          danger: true,
                          run: async () => {
                            if (
                              await ask(
                                `Remove ${i.name}? Secrets already pushed stay where they are.`,
                                { confirm: "Remove", danger: true },
                              )
                            ) {
                              await deleteIntegration(pid, i.id);
                              load();
                            }
                          },
                        },
                      ]}
                    />
                  </div>
                </td>
              </tr>
            ))}
            {list && !list.length && (
              <EmptyRow
                cols={6}
                icon="layers"
                title="No integrations yet"
                hint="Add GitHub Actions, Vercel or Railway."
              />
            )}
          </tbody>
        </table>
        <TableFoot>{plural((list || []).length, "integration")}</TableFoot>
      </div>
      <p className="text-muted" style={{ fontSize: 13, marginTop: 14 }}>
        Syncs add and update values. Secrets deleted here are not removed from
        the destination.
      </p>
      {open && (
        <AddIntegration
          project={project}
          onClose={() => setOpen(false)}
          onDone={() => {
            setOpen(false);
            load();
          }}
        />
      )}
    </>
  );
}
