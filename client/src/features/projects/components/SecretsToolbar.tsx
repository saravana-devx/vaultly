import { Icon, bar, button, input } from "@/components/ui";
import type { Project } from "../schemas";
import { crumbBtn } from "./styles";
import { EnvPicker } from "./EnvPicker";

// Environment picker, folder breadcrumb, cross-environment search and the export / import / add buttons.
export function SecretsToolbar({
  project,
  env,
  setEnv,
  path,
  setPath,
  q,
  setQ,
  canWrite,
  gated,
  onExport,
  onImport,
  onAdd,
}: {
  project: Project;
  env: string;
  setEnv: (slug: string) => void;
  path: string;
  setPath: (path: string) => void;
  q: string;
  setQ: (q: string) => void;
  canWrite: boolean;
  gated: boolean;
  onExport: () => void;
  onImport: () => void;
  onAdd: () => void;
}) {
  const parts = path.split("/").filter(Boolean);
  return (
    <div className={bar}>
      <EnvPicker project={project} env={env} setEnv={setEnv} />
      <div className="flex min-w-0 flex-1 items-center pl-1.5 font-mono text-[13px] text-muted">
        <button className={crumbBtn} onClick={() => setPath("/")}>
          /
        </button>
        {parts.map((p, i) => (
          <span key={i}>
            <button
              className={crumbBtn}
              onClick={() => setPath("/" + parts.slice(0, i + 1).join("/"))}
            >
              {p}
            </button>
            {i < parts.length - 1 && "/"}
          </span>
        ))}
      </div>
      <div className="relative [&>svg]:pointer-events-none [&>svg]:absolute [&>svg]:top-2 [&>svg]:left-2.5 [&>svg]:text-muted">
        <Icon name="search" size={15} />
        <input
          className={input({ className: "h-8 w-[210px] pl-8" })}
          placeholder="Search all secrets"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <button className={button()} onClick={onExport}>
        <Icon name="download" size={15} /> Export
      </button>
      {canWrite && !gated && (
        <button className={button()} onClick={onImport}>
          <Icon name="upload" size={15} /> Import
        </button>
      )}
      {canWrite && (
        <button className={button({ variant: "primary" })} onClick={onAdd}>
          <Icon name="plus" size={15} /> Add secret
        </button>
      )}
    </div>
  );
}
