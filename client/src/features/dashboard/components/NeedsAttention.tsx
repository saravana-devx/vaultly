import type { Row } from "@/lib/types";
import { Link } from "react-router-dom";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/cn";
import { tile } from "../components/styles";
import { card, cardHead, cardTitle } from "./styles";

// Tokens and secrets that expire soon, most urgent first.
export function NeedsAttention({
  stats,
  projects,
  allAttn,
  setAllAttn,
  admin,
  attention,
  shownAttn,
}: {
  stats: Row | null;
  projects: Row | null;
  allAttn: boolean;
  setAllAttn: (v: boolean) => void;
  admin: boolean;
  attention: Row[];
  shownAttn: Row[];
}) {
  return (
    <>
      {admin && stats?.attention && (
        <section className={cn(card, "mb-0")}>
          <div className={cardHead}>
            <div className={cardTitle}>
              <i className={tile(attention.length ? "warn" : "accent")}>
                <Icon name="alert" size={16} />
              </i>
              Needs attention
              {attention.length > 0 && (
                <span className="ml-2 inline-grid h-5 min-w-5 place-items-center rounded-[99px] bg-warn-soft px-1.5 align-[1px] text-[12px] font-semibold text-warn">
                  {attention.length}
                </span>
              )}
            </div>
          </div>
          {attention.length === 0 ? (
            <div className="flex items-center gap-[9px] px-[22px] py-[18px] text-[13px] text-muted [&_svg]:text-accent">
              <Icon name="check" size={16} /> Nothing needs attention.
            </div>
          ) : (
            <div className="grid">
              {shownAttn.map((a, i) => (
                <Link
                  key={i}
                  to={`/dashboard/projects/${a.project_id}`}
                  className="grid grid-cols-[26px_minmax(0,1fr)_auto] items-center gap-[11px] border-b border-line px-[22px] py-2.5 hover:bg-[rgba(255,255,255,0.025)]"
                >
                  <span
                    className={cn(
                      "grid size-[26px] place-items-center rounded-[7px]",
                      a.kind === "secret"
                        ? "bg-info-soft text-info"
                        : "bg-warn-soft text-warn",
                    )}
                  >
                    <Icon
                      name={a.kind === "secret" ? "key2" : "alert"}
                      size={14}
                    />
                  </span>
                  <span className="grid min-w-0">
                    <b
                      className={cn(
                        "overflow-hidden text-[13px] font-medium text-ellipsis whitespace-nowrap",
                        a.kind === "secret" && "font-mono",
                      )}
                    >
                      {a.token}
                    </b>
                    <small className="text-[12px] text-muted">
                      {a.project}
                    </small>
                  </span>
                  <span
                    className={cn(
                      "text-[12px] whitespace-nowrap",
                      /expired/i.test(a.reason) ? "text-danger" : "text-warn",
                    )}
                  >
                    {a.reason
                      .replace("Secret expires", "Expires")
                      .replace("Secret expired", "Expired")
                      .replace(/\b1 days\b/, "1 day")}
                  </span>
                </Link>
              ))}
              {attention.length > 4 && (
                <button
                  className="m-0 w-full cursor-pointer border-0 px-4 py-2.5 text-left text-[13px] text-muted [background:none] hover:text-ink"
                  onClick={() => setAllAttn(!allAttn)}
                >
                  {allAttn ? "Show fewer" : `Show ${attention.length - 4} more`}
                </button>
              )}
            </div>
          )}
        </section>
      )}
    </>
  );
}
