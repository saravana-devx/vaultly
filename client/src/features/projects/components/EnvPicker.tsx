import { Icon, seg, segButton, segLock } from "@/components/ui";
import type { Project } from "../schemas";

export function EnvPicker({
  project,
  env,
  setEnv,
}: {
  project: Project;
  env: string;
  setEnv: (slug: string) => void;
}) {
  return (
    <div className={seg()} role="tablist">
      {project.environments.map((e) => (
        <button
          key={e.id}
          role="tab"
          aria-selected={env === e.slug}
          className={segButton({ on: env === e.slug })}
          onClick={() => setEnv(e.slug)}
          title={e.protected ? "Protected: changes need approval" : undefined}
        >
          {e.protected && (
            <span className={segLock}>
              <Icon name="shield" size={12} />
            </span>
          )}
          {e.name}
        </button>
      ))}
    </div>
  );
}
