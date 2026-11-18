import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useAuth } from "@/features/auth";
import { Avatar, Icon, shortName } from "@/components/ui";
import { getAuditPage } from "../api";
import type { AuditEvent } from "../schemas";
import { describeEvent } from "@/lib/events";
import {
  button,
  input,
  pageHead,
  scrollX,
  table,
  tableCell,
  tableHead,
  tableRow,
} from "@/components/ui";
import { EmptyRow, Rel, StateDot, TableFoot, plural } from "@/components/ui";

// search box with the magnifier icon inside the input (old .search; not in primitives.ts)
const search =
  "relative [&>svg]:pointer-events-none [&>svg]:absolute [&>svg]:top-2 [&>svg]:left-2.5 [&>svg]:text-muted";
// old .alert (not in primitives.ts)
const alert =
  "mb-4 rounded-[8px] bg-danger-soft px-3 py-2.5 text-[13.5px] text-danger";

const KINDS: [string, string][] = [
  ["", "All events"],
  ["secret", "Secrets"],
  ["token", "Service tokens"],
  ["auth", "Sign-ins"],
  ["member", "Members"],
  ["project", "Projects"],
  ["environment", "Environments"],
  ["webhook", "Webhooks"],
  ["integration", "Integrations"],
  ["dynamic", "Dynamic secrets"],
  ["org", "Backups"],
];

const uniqueById = (rows: AuditEvent[]) => {
  const seen = new Set<string>();
  return rows.filter((r) => !seen.has(r.id) && seen.add(r.id));
};

export default function Audit() {
  const { orgId } = useAuth();
  const [kind, setKind] = useState("");
  const [q, setQ] = useState("");
  // The type filter runs on the server so it covers the whole log. Actor, resource and IP are
  // stored encrypted, so the search box can only look through the events loaded so far.
  // Pages are fetched with a cursor ("before" = the last event id of the previous page).
  const audit = useInfiniteQuery({
    queryKey: ["audit", orgId, kind],
    queryFn: ({ pageParam }) =>
      getAuditPage(orgId!, { before: pageParam, kind }),
    initialPageParam: "",
    getNextPageParam: (page) => page.next || undefined,
  });
  // pages can overlap when new events arrive between requests: keep each event once
  const events = uniqueById(audit.data?.pages.flatMap((p) => p.events) ?? []);
  const next = audit.hasNextPage ? "more" : "";
  const loading = audit.isFetching;
  const err = audit.error?.message ?? "";
  const needle = q.trim().toLowerCase();
  const shown = events.filter(
    (e) =>
      !needle ||
      `${e.actor} ${e.resource} ${e.ip} ${e.project ?? ""}`
        .toLowerCase()
        .includes(needle),
  );
  return (
    <>
      <div className={pageHead}>
        <div>
          <h1>Audit log</h1>
          <p>Who did what in this workspace, newest first.</p>
        </div>
        <button
          className={button()}
          disabled={loading}
          onClick={() => audit.refetch()}
        >
          <Icon name="rotate" size={15} /> Refresh
        </button>
      </div>
      <div className="flex flex-wrap gap-2 pb-3.5">
        <div className={search}>
          <Icon name="search" size={15} />
          <input
            className={input({ className: "h-8 w-auto min-w-[150px] pl-8" })}
            placeholder="Search actor, resource, project or IP"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select
          className={input({
            kind: "select",
            className: "w-auto min-w-[150px]",
          })}
          value={kind}
          onChange={(e) => {
            setKind(e.target.value);
          }}
        >
          {KINDS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      {err && <div className={alert}>{err}</div>}
      <div className={scrollX()}>
        <table className={table({ className: "min-w-[880px] table-fixed" })}>
          <colgroup>
            <col style={{ width: 120 }} />
            <col style={{ width: 230 }} />
            <col />
            <col style={{ width: 170 }} />
            <col style={{ width: 140 }} />
          </colgroup>
          <thead>
            <tr>
              <th className={tableHead()}>When</th>
              <th className={tableHead()}>Actor</th>
              <th className={tableHead()}>Event</th>
              <th className={tableHead()}>Project</th>
              <th className={tableHead()}>IP address</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((e) => {
              const ev = describeEvent(e.action);
              return (
                <tr key={e.id} className={tableRow()}>
                  <td
                    className={tableCell({
                      className: "overflow-hidden whitespace-nowrap text-muted",
                    })}
                  >
                    <Rel iso={e.at} />
                  </td>
                  <td className={tableCell({ className: "overflow-hidden" })}>
                    <div className="flex min-w-0 items-center gap-[9px] *:first:flex-none">
                      <Avatar
                        name={e.actor.replace("token:", "") || "?"}
                        size={24}
                      />
                      <span
                        className="overflow-hidden leading-[1.35] font-normal text-ellipsis whitespace-nowrap text-ink2"
                        title={e.actor}
                      >
                        {shortName(e.actor)}
                      </span>
                    </div>
                  </td>
                  <td
                    className={tableCell({
                      className:
                        "overflow-hidden [&>span:first-child]:max-w-full",
                    })}
                  >
                    <StateDot tone={ev.tone}>{ev.label}</StateDot>
                    {(e.resource || e.metadata?.env) && (
                      <div
                        className="mt-0.5 overflow-hidden font-mono text-[12.5px] leading-[1.4] text-ellipsis whitespace-nowrap text-muted"
                        title={e.resource ?? undefined}
                      >
                        {e.resource}
                        {e.metadata?.env && <span> · {e.metadata.env}</span>}
                      </div>
                    )}
                  </td>
                  <td
                    className={tableCell({
                      className:
                        "overflow-hidden text-ellipsis whitespace-nowrap text-muted",
                    })}
                    title={e.project || e.project_id || undefined}
                  >
                    {e.project ||
                      (e.project_id ? <i>Deleted project</i> : "Workspace")}
                  </td>
                  <td
                    className={tableCell({
                      className:
                        "overflow-hidden font-mono text-[12.5px] whitespace-nowrap text-muted",
                    })}
                  >
                    {e.ip}
                  </td>
                </tr>
              );
            })}
            {!shown.length && loading && (
              <EmptyRow cols={5} icon="log" title="Loading events…" />
            )}
            {!shown.length && !loading && (
              <EmptyRow
                cols={5}
                icon="log"
                title={
                  events.length
                    ? "No loaded events match your search"
                    : kind
                      ? "No events of this type"
                      : "No events yet"
                }
                hint={
                  events.length
                    ? next
                      ? "Load more events to search further back."
                      : "Try a different search."
                    : "Activity in this workspace will appear here."
                }
              />
            )}
          </tbody>
        </table>
        <TableFoot
          right={
            next && (
              <button
                className={button({ size: "sm" })}
                disabled={loading}
                onClick={() => audit.fetchNextPage()}
              >
                {loading ? "Loading…" : "Load more"}
              </button>
            )
          }
        >
          {plural(events.length, "event")}
          {shown.length !== events.length && ` of ${events.length} loaded`}
          {next && !needle && " · more available"}
        </TableFoot>
      </div>
    </>
  );
}
