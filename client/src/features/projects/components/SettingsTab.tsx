import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ask,
  bar,
  button,
  cn,
  input,
  table,
  tableCell,
  tableHead,
  tableRow,
  toggle,
} from "@/components/ui";
import { alert } from "./styles";
import {
  createEnvironment,
  deleteEnvironment,
  deleteProject,
  setEnvironmentProtected,
} from "../api";
import { refreshProjects } from "../queries";
import {
  newEnvironmentSchema,
  type NewEnvironmentInput,
  type Project,
} from "../schemas";

export function Settings({
  project,
  reload,
  nav,
}: {
  project: Project;
  reload: () => void;
  nav: (to: string) => void;
}) {
  const { register, handleSubmit, reset } = useForm<NewEnvironmentInput>({
    resolver: zodResolver(newEnvironmentSchema),
    defaultValues: { name: "" },
  });
  const [err, setErr] = useState("");
  return (
    <>
      <div className="mt-7 mb-3 flex items-center justify-between">
        <h2 className="text-[13.5px] font-semibold tracking-[-0.015em]">
          Environments
        </h2>
      </div>
      {err && <div className={alert}>{err}</div>}
      <table className={table()}>
        <thead>
          <tr>
            <th className={tableHead()}>Name</th>
            <th className={tableHead()}>Slug</th>
            <th className={tableHead()}>
              Approvals
              <span className="font-normal">
                {" "}
                · non-admin changes need a second person
              </span>
            </th>
            <th className={tableHead()} />
          </tr>
        </thead>
        <tbody>
          {project.environments.map((e) => (
            <tr key={e.id} className={tableRow()}>
              <td className={tableCell({ className: "font-medium" })}>
                {e.name}
              </td>
              <td
                className={tableCell({
                  className: "font-mono text-[13px] text-muted",
                })}
              >
                {e.slug}
              </td>
              <td className={tableCell()}>
                <span className="inline-flex items-center gap-[9px] text-[13px] text-ink2">
                  <label className={toggle}>
                    <input
                      type="checkbox"
                      aria-label={`Require approval for ${e.name}`}
                      checked={!!e.protected}
                      onChange={async (ev) => {
                        try {
                          await setEnvironmentProtected(
                            project.id,
                            e.id,
                            ev.target.checked,
                          );
                          reload();
                        } catch (x) {
                          setErr(x.message);
                        }
                      }}
                    />
                    <i />
                  </label>
                  {e.protected ? "Required" : "Off"}
                </span>
              </td>
              <td className={tableCell({ className: "text-right" })}>
                <button
                  className={button({
                    variant: "ghost",
                    size: "sm",
                    className: "text-danger",
                  })}
                  onClick={async () => {
                    if (
                      await ask(`Delete ${e.name} and all its secrets?`, {
                        confirm: "Delete",
                        danger: true,
                      })
                    ) {
                      try {
                        await deleteEnvironment(project.id, e.id);
                        reload();
                      } catch (x) {
                        setErr(x.message);
                      }
                    }
                  }}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <form
        className={cn(bar, "pt-4")}
        onSubmit={handleSubmit(async ({ name }) => {
          try {
            await createEnvironment(project.id, name);
            reset();
            setErr("");
            reload();
          } catch (x) {
            setErr(x.message);
          }
        })}
      >
        <input
          className={input({ className: "h-[34px] max-w-[260px]" })}
          placeholder="New environment, e.g. QA"
          {...register("name")}
          required
        />
        <button className={button()}>Add environment</button>
      </form>
      <div className="mt-10 flex items-center justify-between gap-5 border-t border-line pt-[22px]">
        <div>
          <b className="[display:block] font-medium">Delete this project</b>
          <span className="text-[13.5px] text-muted">
            Permanently removes all secrets, versions and tokens. This can’t be
            undone.
          </span>
        </div>
        <button
          className={button({ variant: "danger" })}
          onClick={async () => {
            if (
              await ask(
                `Delete "${project.name}" and ALL its secrets? This cannot be undone.`,
                { confirm: "Delete", danger: true },
              )
            ) {
              await deleteProject(project.id);
              refreshProjects();
              nav("/dashboard/projects");
            }
          }}
        >
          Delete project
        </button>
      </div>
    </>
  );
}
