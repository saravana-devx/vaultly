import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { compareEnvironments, compareUrl } from "./api";
import type { CompareProject } from "./schemas";
import { CompareTable } from "./CompareTable";
import { Icon } from "@/components/ui";
import { plural } from "@/components/ui";
import { bar, cn, input, seg, segButton } from "@/components/ui";

// `.alert` / `.alert.warn` (not in primitives yet)
const alert =
  "mb-4 rounded-lg bg-danger-soft px-3 py-2.5 text-[13.5px] text-danger";
const alertWarn = cn(alert, "bg-warn-soft text-warn");

const dotCls = "inline-block size-2 rounded-[99px]";
type Filter = "drift" | "all";

// Lines up environments key by key. Values never leave the server: each cell shows which
// variant an environment has (same letter = same value), so drift is visible without reveals.
export default function Compare({ project }: { project: CompareProject }) {
  const pid = project.id;
  const all: string[] = project.environments.map((e) => e.slug);
  const [envs, setEnvs] = useState<string[]>(all);
  const [path, setPath] = useState("/");
  const [draft, setDraft] = useState("/");
  const [filter, setFilter] = useState<Filter>("drift");
  // compares as soon as two or more environments are picked
  const compare = useQuery({
    queryKey: [compareUrl(pid, envs, path)],
    queryFn: () => compareEnvironments(pid, envs, path),
    enabled: envs.length >= 2,
  });
  const data = envs.length >= 2 ? (compare.data ?? null) : null;
  const err = compare.error?.message ?? "";

  const toggle = (slug: string) =>
    setEnvs((cur) =>
      cur.includes(slug)
        ? cur.filter((e) => e !== slug)
        : all.filter((e) => cur.includes(e) || e === slug),
    );
  const rows = (data?.rows || []).filter(
    (r) => filter === "all" || r.status !== "same",
  );
  const cols = (data?.envs.length || 0) + 2;

  return (
    <>
      <div className={cn(bar, "flex-wrap gap-2.5 pt-[18px]")}>
        <div
          className={seg()}
          role="group"
          aria-label="Environments to compare"
        >
          {project.environments.map((e) => (
            <button
              key={e.id}
              aria-pressed={envs.includes(e.slug)}
              className={segButton({ on: envs.includes(e.slug) })}
              onClick={() => toggle(e.slug)}
            >
              {e.name}
            </button>
          ))}
        </div>
        <form
          className="inline-flex items-center gap-1.5 text-muted"
          onSubmit={(e) => {
            e.preventDefault();
            setPath(draft.trim() || "/");
          }}
        >
          <Icon name="folder" size={14} />
          <input
            className={input({ className: "h-8 w-[160px] font-mono" })}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-label="Folder"
            placeholder="/"
          />
        </form>
        <div className="flex-1" />
        <div className={seg()} role="tablist">
          <button
            role="tab"
            aria-selected={filter === "drift"}
            className={segButton({ on: filter === "drift" })}
            onClick={() => setFilter("drift")}
          >
            Differences
          </button>
          <button
            role="tab"
            aria-selected={filter === "all"}
            className={segButton({ on: filter === "all" })}
            onClick={() => setFilter("all")}
          >
            All keys
          </button>
        </div>
      </div>

      {envs.length < 2 && (
        <div className={alertWarn}>Pick at least two environments.</div>
      )}
      {err && <div className={alert}>{err}</div>}

      {data && (
        <div className="mt-1 mb-[14px] flex flex-wrap gap-[22px] text-[13px] text-ink2">
          <span className="inline-flex items-center gap-[7px]">
            <b className={cn(dotCls, "bg-danger")} />
            {plural(data.summary.missing, "key")} missing somewhere
          </span>
          <span className="inline-flex items-center gap-[7px]">
            <b className={cn(dotCls, "bg-warn")} />
            {data.summary.differs} with different values
          </span>
          <span className="inline-flex items-center gap-[7px]">
            <b className={cn(dotCls, "bg-accent")} />
            {data.summary.same} identical
          </span>
        </div>
      )}

      {data && <CompareTable data={data} rows={rows} cols={cols} />}
    </>
  );
}
