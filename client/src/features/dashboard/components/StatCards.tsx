import type { Row } from "@/lib/types";
import type { AuthValue } from "@/features/auth";
import { Stat } from "../components/Stat";

export function StatCards({
  org,
  stats,
  projects,
  admin,
  attention,
  expiringTokens,
  envCount,
  perProject,
}: {
  org: AuthValue["org"];
  stats: Row | null;
  projects: Row | null;
  admin: boolean;
  attention: Row[];
  expiringTokens: number;
  envCount: number;
  perProject: number;
}) {
  return (
    <div className="mb-4 grid grid-cols-3 gap-4 max-[760px]:grid-cols-[1fr]">
      <Stat
        icon="key2"
        label="Service tokens"
        caption="Machines"
        value={stats?.tokens}
        pill={
          stats
            ? expiringTokens
              ? [`${expiringTokens} need attention`, "warn"]
              : ["All healthy", "ok"]
            : null
        }
        foot="Each token is limited to one environment and path."
      />
      <Stat
        icon="users"
        label="Members"
        caption="People"
        value={stats?.members}
        to="/dashboard/members"
        pill={
          stats
            ? stats.pending_invites
              ? [`${stats.pending_invites} pending`, "info"]
              : ["No pending invites", "plain"]
            : null
        }
        foot={`You are ${org?.role === "admin" ? "an" : "a"} ${org?.role} in this workspace.`}
      />
      <Stat
        icon="layers"
        label="Projects"
        caption="Workspace"
        value={stats?.projects}
        to="/dashboard/projects"
        pill={stats ? [`${envCount} environments`, "plain"] : null}
        foot={stats ? `About ${perProject} secrets per project.` : " "}
      />
    </div>
  );
}
