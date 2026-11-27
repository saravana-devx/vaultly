import type { Row } from "@/lib/types";
import { Link } from "react-router-dom";
import { Icon, button } from "@/components/ui";
import { cn } from "@/lib/cn";
import { pillClass } from "../components/styles";

// buttons on the dark hero band
const heroBtn = "h-9 px-3.5";

const glassBtn = button({
  className: cn(
    heroBtn,
    "border-[rgba(255,255,255,0.16)] bg-[rgba(255,255,255,0.1)] text-[#eef3f1] hover:border-[rgba(255,255,255,0.26)] hover:bg-[rgba(255,255,255,0.18)] light:hover:border-[rgba(255,255,255,0.26)] light:hover:bg-[rgba(255,255,255,0.18)]",
  ),
});

// Dark band at the top: secrets under management and quick actions.
export function Hero({
  stats,
  projects,
  admin,
  first,
  envCount,
}: {
  stats: Row | null;
  projects: Row | null;
  admin: boolean;
  first: string;
  envCount: number;
}) {
  return (
    <section className="relative mb-4 flex flex-wrap items-center justify-between gap-6 overflow-hidden rounded-2xl border border-[rgba(255,255,255,0.07)] px-[30px] py-7 text-[#eef3f1] [background:radial-gradient(110%_150%_at_100%_0,rgba(62,207,142,0.28),transparent_55%),linear-gradient(135deg,#10261f,#0a1512)] *:relative before:pointer-events-none before:absolute before:inset-0 before:[mask-image:linear-gradient(90deg,transparent_15%,#000)] before:content-[''] before:[background:repeating-linear-gradient(115deg,rgba(255,255,255,0.04)_0_1px,transparent_1px_40px)] light:border-transparent light:shadow-panel light:[background:radial-gradient(110%_150%_at_100%_0,rgba(27,212,136,0.34),transparent_55%),linear-gradient(135deg,#1c3a3a,#14232a)]">
      <div>
        <span className="text-[13.5px] text-[rgba(238,243,241,0.72)]">
          Secrets under management
        </span>
        <div className="mt-2 flex flex-wrap items-center gap-3.5">
          <b className="text-[46px] leading-none font-semibold tracking-[-0.04em] tabular-nums max-[760px]:text-[38px]">
            {stats?.secrets ?? "–"}
          </b>
          {stats && (
            <span
              className={pillClass(
                "ok",
                "bg-[rgba(62,207,142,0.18)] text-[#7be8b6]",
              )}
            >
              <Icon name="shield" size={13} /> Encrypted at rest
            </span>
          )}
        </div>
        <div className="mt-3 text-[13px] text-[rgba(238,243,241,0.64)]">
          {stats
            ? `${stats.projects} project${stats.projects === 1 ? "" : "s"} · ${envCount} environment${envCount === 1 ? "" : "s"} · ${stats.events_24h} events in the last 24 hours`
            : " "}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {admin && (
          <Link
            className={button({ variant: "primary", className: heroBtn })}
            to="/dashboard/projects?new=1"
          >
            <Icon name="plus" size={15} /> New project
          </Link>
        )}
        <Link className={glassBtn} to={first}>
          <Icon name="key2" size={15} /> Add secret
        </Link>
        {admin && (
          <Link className={glassBtn} to="/dashboard/members?invite=1">
            <Icon name="users" size={15} /> Invite
          </Link>
        )}
      </div>
    </section>
  );
}
