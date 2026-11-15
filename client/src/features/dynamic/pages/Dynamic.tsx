import type { Row } from "@/lib/types";
import { useState } from "react";
import {
  Icon,
  Modal,
  copy,
  ask,
  toast,
  EmptyRow,
  EnvTag,
  RowMenu,
  StateDot,
  TableFoot,
  plural,
  bar,
  button,
  cn,
  field,
  input,
  modalActions,
  scrollX,
  table,
  tableCell,
  tableHead,
  tableRow,
} from "@/components/ui";
import { alert, cellSub, left } from "../components/styles";
import { AddDynamic } from "../components/AddDynamic";
import { Leases } from "../components/Leases";
import { useQuery } from "@tanstack/react-query";
import { deleteDynamic, generateLease, listDynamic } from "../api";
import type { DynamicConfig, LeaseCredentials } from "../schemas";

const cellMain = "font-medium leading-[1.35] text-ink";

const fmtTTL = (s: number) =>
  s % 3600 === 0 ? `${s / 3600}h` : s % 60 === 0 ? `${s / 60}m` : `${s}s`;

export default function Dynamic({ project }: { project: Row }) {
  const pid = project.id;
  const [open, setOpen] = useState(false);
  const [lease, setLease] = useState<
    (LeaseCredentials & { cfg: DynamicConfig }) | null
  >(null);
  const [leases, setLeases] = useState<DynamicConfig | null>(null);
  const { data: list = null, refetch: load } = useQuery({
    queryKey: [`/projects/${pid}/dynamic`],
    queryFn: () => listDynamic(pid),
  });

  const generate = async (d: DynamicConfig) => {
    try {
      setLease({ cfg: d, ...(await generateLease(pid, d.id)) });
      load();
    } catch (e) {
      toast(e.message);
    }
  };
  return (
    <>
      <div className={cn(bar, "pt-[18px]")}>
        <div className="text-muted" style={{ flex: 1 }}>
          Generate database credentials on demand. Each one is unique, expires
          automatically, and is deleted from the database when it does.
        </div>
        <button
          className={button({ variant: "primary" })}
          onClick={() => setOpen(true)}
        >
          <Icon name="plus" size={15} /> New dynamic secret
        </button>
      </div>
      <div className={scrollX()}>
        <table className={table()}>
          <thead>
            <tr>
              <th className={tableHead()}>Name</th>
              <th className={tableHead()}>Environment</th>
              <th className={tableHead()}>Target</th>
              <th className={tableHead()}>Lifetime</th>
              <th className={tableHead()}>Active</th>
              <th className={tableHead()} style={{ width: 230 }} />
            </tr>
          </thead>
          <tbody>
            {(list || []).map((d) => (
              <tr className={tableRow()} key={d.id}>
                <td className={tableCell()}>
                  <div className={cellMain}>{d.name}</div>
                  <div className={cellSub}>PostgreSQL</div>
                </td>
                <td className={tableCell()}>
                  <EnvTag slug={d.env} />
                </td>
                <td
                  className={tableCell({ className: "font-mono text-muted" })}
                  style={{ fontSize: 12.5 }}
                >
                  {d.target.admin_user}@{d.target.host}/{d.target.database}
                </td>
                <td className={tableCell({ className: "text-muted" })}>
                  {fmtTTL(d.default_ttl_s)}{" "}
                  <span style={{ opacity: 0.7 }}>
                    (max {fmtTTL(d.max_ttl_s)})
                  </span>
                </td>
                <td className={tableCell()}>
                  {d.active_leases ? (
                    <StateDot tone="ok">{d.active_leases}</StateDot>
                  ) : (
                    <span className="text-muted">None</span>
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
                      onClick={() => generate(d)}
                    >
                      Generate credentials
                    </button>
                    <RowMenu
                      items={[
                        {
                          label: "View leases",
                          icon: "history",
                          run: () => setLeases(d),
                        },
                        {
                          label: "Delete",
                          icon: "trash",
                          danger: true,
                          run: async () => {
                            if (
                              await ask(
                                `Delete ${d.name}? All active credentials are revoked.`,
                                { confirm: "Delete", danger: true },
                              )
                            ) {
                              await deleteDynamic(pid, d.id);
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
                icon="key2"
                title="No dynamic secrets yet"
                hint="Create one to hand out short-lived database credentials."
              />
            )}
          </tbody>
        </table>
        <TableFoot>{plural((list || []).length, "dynamic secret")}</TableFoot>
      </div>
      {list && list.length > 0 && (
        <p className="text-muted" style={{ fontSize: 13, marginTop: 14 }}>
          From CI or an app, use a service token:{" "}
          <span className="font-mono">
            POST /api/v1/dynamic/{list[0].name}/lease
          </span>
        </p>
      )}
      {open && (
        <AddDynamic
          project={project}
          onClose={() => setOpen(false)}
          onDone={() => {
            setOpen(false);
            load();
          }}
        />
      )}
      {lease && (
        <Modal title="Credentials generated" onClose={() => setLease(null)}>
          <div className={alert(true)}>
            This password won’t be shown again. It expires{" "}
            {new Date(lease.expires_at).toLocaleString()} (
            {left(lease.expires_at)}).
          </div>
          {[
            ["Username", lease.username],
            ["Password", lease.password],
            ["Connection URL", lease.connection_url],
          ].map(([k, v]) => (
            <div className={field} key={k}>
              <label>{k}</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  className={input({ className: "font-mono" })}
                  readOnly
                  value={v}
                  onFocus={(e) => e.target.select()}
                />
                <button
                  type="button"
                  className={button()}
                  onClick={async () => copy(v, `${k} copied`)}
                >
                  Copy
                </button>
              </div>
            </div>
          ))}
          <div className={modalActions}>
            <button
              className={button({ variant: "primary" })}
              onClick={() => setLease(null)}
            >
              Done
            </button>
          </div>
        </Modal>
      )}
      {leases && (
        <Leases
          pid={pid}
          cfg={leases}
          onClose={() => {
            setLeases(null);
            load();
          }}
        />
      )}
    </>
  );
}
