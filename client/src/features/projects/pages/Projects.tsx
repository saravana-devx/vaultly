import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useSearchParams } from "react-router-dom";
import { createProject } from "../api";
import { refreshProjects, useProjects } from "../queries";
import { newProjectSchema, type NewProjectInput } from "../schemas";
import { useAuth } from "@/features/auth";
import { Avatar, Modal, Icon, ago } from "@/components/ui";
import { EnvTag } from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  button,
  empty,
  field,
  input,
  modalActions,
  pageHead,
  spinner,
} from "@/components/ui";

// search box with the magnifier icon inside the input (old .search; not in primitives.ts)
const search =
  "relative [&>svg]:pointer-events-none [&>svg]:absolute [&>svg]:top-2 [&>svg]:left-2.5 [&>svg]:text-muted";
// old .alert (not in primitives.ts)
const alert =
  "mb-4 rounded-[8px] bg-danger-soft px-3 py-2.5 text-[13.5px] text-danger";

// grid shared by the header and the rows of the project list
const rowGrid =
  "grid grid-cols-[minmax(0,1.4fr)_minmax(0,1.5fr)_56px_96px_16px] items-center gap-4 border-b border-line px-4 [&_svg]:text-muted max-[960px]:grid-cols-[minmax(0,1fr)_56px_16px]";

export default function Projects() {
  const { orgId, org } = useAuth();
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(params.get("new") === "1");
  const { register, handleSubmit, reset } = useForm<NewProjectInput>({
    resolver: zodResolver(newProjectSchema),
    defaultValues: { name: "" },
  });
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const list = useProjects(orgId ?? undefined).data ?? null;
  const close = () => {
    setOpen(false);
    params.delete("new");
    setParams(params, { replace: true });
  };
  const create = handleSubmit(async ({ name }) => {
    setErr("");
    try {
      await createProject(orgId!, name);
      close();
      reset();
      refreshProjects();
    } catch (x) {
      setErr(x.message);
    }
  });
  const shown = (list || []).filter((p) =>
    p.name.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <>
      <div className={pageHead}>
        <div>
          <h1>Projects</h1>
          <p>Each project has its own encryption key and environments.</p>
        </div>
        <div className="flex gap-2">
          <div className={search}>
            <Icon name="search" size={15} />
            <input
              className={input({ className: "h-8 w-[210px] pl-8" })}
              placeholder="Search projects"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          {org?.role === "admin" && (
            <button
              className={button({ variant: "primary", className: "h-[34px]" })}
              onClick={() => setOpen(true)}
            >
              <Icon name="plus" size={15} /> New project
            </button>
          )}
        </div>
      </div>
      {list === null ? (
        <div className={spinner} />
      ) : shown.length === 0 ? (
        <div className={empty}>
          <h3>{list.length ? "No matches" : "No projects yet"}</h3>
          <p>
            {list.length
              ? "Try a different search."
              : org?.role === "admin"
                ? "Create your first project to start storing secrets."
                : "Ask an admin to create one."}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-[10px] border border-line bg-surface">
          <div
            className={cn(rowGrid, "h-[34px] bg-bg2 text-[12px] text-muted")}
          >
            <span>Name</span>
            <span className="max-[960px]:hidden">Environments</span>
            <span>Secrets</span>
            <span className="max-[960px]:hidden">Last activity</span>
            <span />
          </div>
          {shown.map((p) => (
            <Link
              to={`/dashboard/projects/${p.id}`}
              key={p.id}
              className={cn(
                rowGrid,
                "min-h-[54px] text-[13.5px] last:border-b-0 hover:bg-hover",
              )}
            >
              <span className="flex min-w-0 items-center gap-[11px] text-[14px] font-medium [&_span]:overflow-hidden [&_span]:text-ellipsis max-[960px]:[&_span]:min-w-0 max-[960px]:[&_span]:whitespace-nowrap">
                <Avatar name={p.name} square size={28} />
                <span>{p.name}</span>
              </span>
              <span className="flex flex-nowrap items-center gap-3.5 overflow-hidden max-[960px]:hidden">
                {p.environments.slice(0, 3).map((e) => (
                  <EnvTag key={e.id} slug={e.slug} />
                ))}
                {p.environments.length > 3 && (
                  <i className="rounded-[5px] border border-line bg-bg2 px-[7px] py-px text-[11.5px] whitespace-nowrap text-ink2 not-italic">
                    +{p.environments.length - 3}
                  </i>
                )}
              </span>
              <span className="tabular-nums">{p.secret_count}</span>
              <span className="text-muted max-[960px]:hidden">
                {p.last_activity ? ago(p.last_activity) : ago(p.created_at)}
              </span>
              <Icon name="right" size={15} />
            </Link>
          ))}
        </div>
      )}
      {open && (
        <Modal title="New project" onClose={close}>
          <form onSubmit={create}>
            {err && <div className={alert}>{err}</div>}
            <div className={field}>
              <label>Project name</label>
              <input
                className={input()}
                autoFocus
                {...register("name")}
                placeholder="payments-api"
                required
              />
            </div>
            <p className="mb-[18px] text-[13px] text-muted">
              Development, Staging and Production are created for you.
            </p>
            <div className={modalActions}>
              <button type="button" className={button()} onClick={close}>
                Cancel
              </button>
              <button className={button({ variant: "primary" })}>
                Create project
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
