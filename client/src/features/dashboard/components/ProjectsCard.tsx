import type { Row } from "@/lib/types";
import { Link } from "react-router-dom";
import { Avatar, Icon, ago, EnvTag } from "@/components/ui";
import { cn } from "@/lib/cn";
import { tile } from "../components/styles";
import { card, cardHead, cardLink, cardTitle } from "./styles";

// grid shared by the header and the rows of the projects card
const projGrid =
  "grid grid-cols-[minmax(0,1.3fr)_minmax(0,1.2fr)_120px_92px] items-center gap-3.5 border-b border-line px-[22px] text-[13px] max-[960px]:grid-cols-[minmax(0,1fr)_100px]";

export function ProjectsCard({
  projects,
  maxSecrets,
}: {
  projects: Row | null;
  maxSecrets: number;
}) {
  return (
    <section className={card}>
      <div className={cardHead}>
        <div className={cardTitle}>
          <i className={tile()}>
            <Icon name="layers" size={16} />
          </i>
          Projects
        </div>
        <Link to="/dashboard/projects" className={cardLink}>
          View all
        </Link>
      </div>
      {projects && projects.length === 0 ? (
        <div className="px-4 py-9 text-center text-muted">
          <h3 className="mb-1 text-[14px] tracking-[-0.015em] text-ink">
            No projects yet
          </h3>
          <p>Projects hold your secrets, grouped by environment.</p>
        </div>
      ) : (
        <div>
          <div
            className={cn(projGrid, "min-h-8 bg-bg2 text-[12px] text-muted")}
          >
            <span>Name</span>
            <span className="max-[960px]:hidden">Environments</span>
            <span>Secrets</span>
            <span className="max-[960px]:hidden">Last activity</span>
          </div>
          {(projects || []).slice(0, 6).map((p: Row) => (
            <Link
              to={`/dashboard/projects/${p.id}`}
              key={p.id}
              className={cn(
                projGrid,
                "min-h-[46px] last:border-b-0 hover:bg-[rgba(255,255,255,0.025)]",
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5 font-medium">
                <Avatar name={p.name} square size={28} />
                <span className="overflow-hidden text-ellipsis whitespace-nowrap">
                  {p.name}
                </span>
              </span>
              <span className="flex flex-nowrap gap-3.5 overflow-hidden max-[960px]:hidden">
                {p.environments.slice(0, 3).map((e: any) => (
                  <EnvTag key={e.id} slug={e.slug} />
                ))}
                {p.environments.length > 3 && (
                  <i className="self-center rounded-[5px] border border-line bg-bg2 px-1.5 py-px whitespace-nowrap text-ink2 [font:11.5px_var(--mono)]">
                    +{p.environments.length - 3}
                  </i>
                )}
              </span>
              <span className="flex items-center gap-2.5">
                <b className="min-w-[22px] font-medium tabular-nums">
                  {p.secret_count}
                </b>
                <u className="h-1 flex-1 overflow-hidden rounded-[2px] bg-line no-underline">
                  <i
                    className="[display:block] h-full rounded-[2px] bg-[#5b5b66]"
                    style={{
                      width: `${(p.secret_count / maxSecrets) * 100}%`,
                    }}
                  />
                </u>
              </span>
              <span className="text-muted max-[960px]:hidden">
                {p.last_activity ? ago(p.last_activity) : "—"}
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
