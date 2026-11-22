import { useEffect, useState } from "react";
import { changesPath, listChanges } from "../api";
import type { ChangesProject } from "../schemas";
import {
  EmptyRow,
  EnvTag,
  Rel,
  TableFoot,
  plural,
  badge,
  badgeTone,
  bar,
  cn,
  scrollX,
  seg,
  segButton,
  table,
  tableCell,
  tableHead,
  tableRow,
} from "@/components/ui";
import { STATUS_LABEL, statusCls } from "../components/styles";
import { Review } from "../components/Review";
import { useQuery } from "@tanstack/react-query";

// Change requests on protected environments: someone proposes, someone else approves.
export default function Changes({
  project,
  onCount,
}: {
  project: ChangesProject;
  onCount?: (n: number) => void;
}) {
  const pid = project.id;
  const [view, setView] = useState<"pending" | "">("pending");
  const [open, setOpen] = useState<string | null>(null);
  const { data: list = null, refetch: load } = useQuery({
    queryKey: [changesPath(pid, view)],
    queryFn: () => listChanges(pid, view),
  });
  // keep the tab's pending count in step with the list
  useEffect(() => {
    if (list && view === "pending") onCount?.(list.length);
  }, [list, view]);

  const protectedEnvs = project.environments.filter((e) => e.protected);
  return (
    <>
      <div className={cn(bar, "pt-[18px]")}>
        <div className="flex-1 text-muted">
          {protectedEnvs.length ? (
            <>
              Changes to{" "}
              {protectedEnvs.map((e, i) => (
                <span key={e.id}>
                  {i > 0 && ", "}
                  <b>{e.name}</b>
                </span>
              ))}{" "}
              by non-admins wait here until someone else approves them.
            </>
          ) : (
            <>
              No environment is protected yet. An admin can turn on approvals in{" "}
              <b>Settings</b>.
            </>
          )}
        </div>
        <div className={seg()} role="tablist">
          <button
            role="tab"
            aria-selected={view === "pending"}
            className={segButton({ on: view === "pending" })}
            onClick={() => setView("pending")}
          >
            Open
          </button>
          <button
            role="tab"
            aria-selected={view === ""}
            className={segButton({ on: view === "" })}
            onClick={() => setView("")}
          >
            All
          </button>
        </div>
      </div>
      <div className={scrollX()}>
        <table className={table()}>
          <thead>
            <tr>
              <th className={tableHead()} style={{ width: "30%" }}>
                Secret
              </th>
              <th className={tableHead()}>Change</th>
              <th className={tableHead()}>Author</th>
              <th className={tableHead()}>Status</th>
              <th className={tableHead()} style={{ width: 130 }}>
                Opened
              </th>
            </tr>
          </thead>
          <tbody>
            {(list || []).map((c) => (
              <tr
                key={c.id}
                className={tableRow({
                  clickable: true,
                  className: "overflow-hidden",
                })}
                onClick={() => setOpen(c.id)}
              >
                <td
                  className={tableCell({
                    className: "font-mono leading-[1.35] font-medium text-ink",
                  })}
                >
                  <EnvTag slug={c.env} />{" "}
                  {c.path !== "/" && (
                    <span className="text-muted">{c.path}/</span>
                  )}
                  {c.key}
                </td>
                <td className={tableCell()}>
                  {c.op === "delete" ? (
                    <span className={badge({ tone: badgeTone("delete") })}>
                      delete
                    </span>
                  ) : (
                    <span
                      className={badge({
                        tone: badgeTone(c.base_version ? "update" : "create"),
                      })}
                    >
                      {c.base_version ? "update" : "create"}
                    </span>
                  )}
                  {c.stale && (
                    <span
                      className={badge({
                        tone: badgeTone("expired"),
                        className: "ml-1.5",
                      })}
                      title="The secret changed after this request was opened"
                    >
                      stale
                    </span>
                  )}
                </td>
                <td className={tableCell({ className: "text-muted" })}>
                  {c.author}
                </td>
                <td className={tableCell()}>
                  <span className={statusCls(c.status)}>
                    {STATUS_LABEL[c.status]}
                  </span>
                  {c.reviewer && c.status !== "pending" && (
                    <span className="text-muted"> · {c.reviewer}</span>
                  )}
                </td>
                <td className={tableCell({ className: "text-muted" })}>
                  <Rel iso={c.created_at} />
                </td>
              </tr>
            ))}
            {list && !list.length && (
              <EmptyRow
                cols={5}
                icon="check"
                title={
                  view ? "Nothing waiting for review" : "No change requests yet"
                }
                hint={
                  view
                    ? "New requests from protected environments show up here."
                    : undefined
                }
              />
            )}
          </tbody>
        </table>
        <TableFoot>{plural((list || []).length, "request")}</TableFoot>
      </div>
      {open && (
        <Review
          pid={pid}
          id={open}
          onClose={() => setOpen(null)}
          onDone={() => {
            setOpen(null);
            load();
          }}
        />
      )}
    </>
  );
}
