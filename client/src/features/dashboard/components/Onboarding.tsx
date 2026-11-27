import type { Row } from "@/lib/types";
import { Link } from "react-router-dom";
import { Icon, button, panel } from "@/components/ui";
import { cn } from "@/lib/cn";

// Getting-started checklist for a new workspace.
export function Onboarding({
  stats,
  seeding,
  admin,
  steps,
  loadSample,
}: {
  stats: Row | null;
  seeding: boolean;
  admin: boolean;
  steps: [string, string, boolean, string][] | false | null;
  loadSample: () => Promise<void>;
}) {
  return (
    <>
      {steps && (
        <section className={cn(panel, "mb-4")}>
          <div className="flex min-h-12 items-center justify-between gap-3 border-b border-line px-[22px] py-4">
            <h2 className="inline-flex items-center text-[13.5px] font-semibold tracking-[-0.015em]">
              Get started
            </h2>
            <span className="inline-flex items-center gap-3.5">
              {admin && stats?.projects === 0 && (
                <button
                  className={button({ size: "sm" })}
                  disabled={seeding}
                  onClick={loadSample}
                >
                  {seeding ? "Creating…" : "Load sample data"}
                </button>
              )}
              <span className="text-muted">
                {steps.filter((s) => s[2]).length} of 3 done
              </span>
            </span>
          </div>
          <div>
            {steps.map(([t, m, done, to]) => (
              <div
                key={t}
                className="grid grid-cols-[24px_1fr_auto] items-center gap-3 border-b border-line px-4 py-3 last:border-b-0"
              >
                <span
                  className={cn(
                    "grid size-[18px] place-items-center rounded-full border-[1.5px] border-line2 text-transparent",
                    done && "border-accent bg-accent text-[#04170e]",
                  )}
                >
                  <Icon name="check" size={12} stroke={3} />
                </span>
                <div>
                  <div
                    className={cn(
                      "text-[13.5px] font-medium",
                      done && "text-muted line-through",
                    )}
                  >
                    {t}
                  </div>
                  <div className="text-[12.5px] text-muted">{m}</div>
                </div>
                {!done && (
                  <Link className={button({ size: "sm" })} to={to}>
                    Start
                  </Link>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
