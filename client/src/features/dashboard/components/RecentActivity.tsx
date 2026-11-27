import type { Row } from "@/lib/types";
import { Link } from "react-router-dom";
import type { AuthValue } from "@/features/auth";
import { Avatar, Icon, ago, shortName } from "@/components/ui";
import { cn } from "@/lib/cn";
import { pillClass, tile } from "../components/styles";
import { card, cardHead, cardLink, cardTitle } from "./styles";

// grid shared by the header and the rows of the recent activity table
const actGrid =
  "grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)_84px_78px] items-center gap-3.5 px-[22px] py-3 max-[760px]:grid-cols-[minmax(0,1fr)_78px]";

const actMuted =
  "overflow-hidden text-[13px] text-ellipsis whitespace-nowrap text-muted";

const VERB: Record<string, string> = {
  "secret.create": "created",
  "secret.update": "updated",
  "secret.read": "revealed",
  "secret.delete": "deleted",
  "secret.rotate": "rotated",
  "secret.rollback": "restored",
  "secret.fetch": "fetched secrets at",
  "secret.export": "exported",
  "secret.import": "imported into",
  "secret.expired": "expired:",
  "token.create": "created token",
  "token.revoke": "revoked token",
  "token.denied": "was blocked by IP allowlist:",
  "auth.login": "signed in",
  "auth.register": "joined",
  "project.create": "created project",
  "project.delete": "deleted project",
  "member.add": "added",
  "member.remove": "removed",
  "member.role_change": "changed the role of",
  "member.invite": "invited",
  "member.join": "joined via invite",
  "member.env_roles": "changed environment access for",
  "environment.create": "added environment",
  "environment.delete": "removed environment",
  "dynamic.lease": "generated credentials for",
  "dynamic.revoke": "revoked credentials",
  "dynamic.create": "created dynamic secret",
  "integration.sync": "synced",
  "integration.create": "added integration",
  "webhook.create": "added webhook",
  "org.backup": "created a backup of",
  "org.restore": "restored a backup into",
};

const leaf = (r = "") => r.split("/").filter(Boolean).pop() || "/";

const isUUID = (s = "") => /^[0-9a-f]{8}-[0-9a-f]{4}-/.test(s);

// What kind of event this was, shown as a small status pill like a payments table's "Success / Pending".
function kindOf(action = "") {
  if (action === "token.denied") return ["Blocked", "bad"];
  if (
    /^secret\.(read|fetch|export)$/.test(action) ||
    action === "dynamic.lease"
  )
    return ["Access", "info"];
  if (/^secret\./.test(action) || /^integration\./.test(action))
    return ["Change", "ok"];
  if (/^auth\./.test(action)) return ["Sign-in", "plain"];
  return ["Admin", "plain"];
}

// Latest audit events (admins) or a short welcome note.
export function RecentActivity({
  org,
  user,
  stats,
  admin,
}: {
  org: AuthValue["org"];
  user: AuthValue["user"];
  stats: Row | null;
  admin: boolean;
}) {
  return (
    <>
      {admin && stats?.recent ? (
        <section className={cn(card, "mb-0")}>
          <div className={cardHead}>
            <div className={cardTitle}>
              <i className={tile()}>
                <Icon name="log" size={16} />
              </i>
              Recent activity
            </div>
            <Link to="/dashboard/audit" className={cardLink}>
              View log
            </Link>
          </div>
          <div>
            <div
              className={cn(
                actGrid,
                "border-y border-line bg-bg2 py-2.5 text-[11.5px] tracking-[0.05em] text-muted uppercase light:bg-[color-mix(in_srgb,#e0e5e9_30%,#fbfcfc)]",
              )}
            >
              <span>Event</span>
              <span className="max-[760px]:hidden">Project</span>
              <span className="max-[760px]:hidden">Type</span>
              <span>When</span>
            </div>
            {stats.recent.slice(0, 6).map((e: Row, i: number) => {
              const [kind, tone] = kindOf(e.action);
              return (
                <div
                  key={i}
                  className={cn(
                    actGrid,
                    "border-b border-line text-[13.5px] whitespace-nowrap text-warn last:border-b-0 hover:bg-hover",
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={e.actor.replace("token:", "")} size={30} />
                    <div className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap text-ink2">
                      <b className="font-medium text-ink">
                        {shortName(e.actor)}
                      </b>{" "}
                      {VERB[e.action] || e.action}{" "}
                      {e.resource &&
                        !["auth.login", "auth.register"].includes(e.action) &&
                        !isUUID(e.resource) && (
                          <code className="text-[12.5px]">
                            {leaf(e.resource)}
                          </code>
                        )}
                    </div>
                  </div>
                  <span className={cn(actMuted, "max-[760px]:hidden")}>
                    {e.project || "—"}
                  </span>
                  <span className="max-[760px]:hidden">
                    <span className={pillClass(tone)}>{kind}</span>
                  </span>
                  <time className={actMuted}>{ago(e.at)}</time>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <section className={cn(card, "mb-0")}>
          <div className={cardHead}>
            <div className={cardTitle}>
              <i className={tile()}>
                <Icon name="shield" size={16} />
              </i>
              Your access
            </div>
          </div>
          <div className="p-4 pt-0 text-[13.5px] text-muted">
            You’re {org?.role === "admin" ? "an" : "a"}{" "}
            <b className="text-ink">{org?.role}</b> in {org?.name}. Signed in as{" "}
            {user?.email}.
          </div>
        </section>
      )}
    </>
  );
}
