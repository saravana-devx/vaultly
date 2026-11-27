import { button, cn } from "@/components/ui";

const pvLink = "flex items-center gap-2 rounded-[6px] px-2 py-[6px] text-ink2";

const pvTab = "-mb-px py-2 text-muted";

const pvTh = "px-0 py-[10px] text-left text-[11.5px] font-medium text-muted";

const pvTd = "border-t border-t-line px-0 py-[11px] whitespace-nowrap";

export function Preview() {
  const rows: [string, string, boolean, string, string][] = [
    [
      "DATABASE_URL",
      "postgres://app:s3cr3t@10.0.4.12/app",
      true,
      "v4",
      "2 hr ago",
    ],
    ["STRIPE_SECRET_KEY", "", false, "v2", "3 d ago"],
    ["SENDGRID_API_KEY", "", false, "v1", "3 d ago"],
    ["JWT_SIGNING_KEY", "", false, "v7", "12 d ago"],
    ["REDIS_URL", "", false, "v1", "12 d ago"],
  ];
  return (
    <div
      className="grid min-h-[420px] grid-cols-[200px_1fr] overflow-hidden rounded-[16px] bg-surface [mask-image:linear-gradient(#000_62%,transparent)] text-left text-[13px] [box-shadow:0_40px_90px_-30px_rgba(0,0,0,0.45),0_0_0_1px_var(--line)] max-[960px]:grid-cols-[1fr]"
      aria-hidden="true"
    >
      <div className="grid [align-content:start] gap-[2px] border-r border-r-line bg-bg2 px-[10px] py-[14px] max-[960px]:hidden">
        <div className="mb-[10px] flex items-center gap-2 px-2 py-[6px] font-semibold max-[960px]:min-w-[180px]">
          <span className="pointer-events-none grid size-[22px] flex-none place-items-center rounded-[6px] bg-ink text-[12px] font-semibold text-bg">
            V
          </span>
          Vaultly
        </div>
        <a className={pvLink}>Overview</a>
        <a
          className={cn(
            pvLink,
            "bg-surface font-medium text-ink [box-shadow:0_0_0_1px_var(--line)]",
          )}
        >
          Projects
        </a>
        <a className={pvLink}>Members</a>
        <a className={pvLink}>Audit log</a>
      </div>
      <div className="min-w-0 px-[22px] py-[18px]">
        <div className="mb-[14px] flex items-center justify-between">
          <b className="text-[16px] tracking-[-0.01em]">payments-api</b>
          <span
            className={button({
              variant: "primary",
              size: "sm",
              context: "site",
            })}
          >
            Add secret
          </span>
        </div>
        <div className="mb-1 flex gap-5 border-b border-b-line">
          <span className={pvTab}>Development</span>
          <span className={pvTab}>Staging</span>
          <span
            className={cn(
              pvTab,
              "border-b-2 border-b-ink font-medium text-ink",
            )}
          >
            Production
          </span>
        </div>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={pvTh}>Key</th>
              <th className={pvTh}>Value</th>
              <th className={pvTh}>Version</th>
              <th className={pvTh}>Updated</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([k, v, show, ver, t]) => (
              <tr key={k}>
                <td className={cn(pvTd, "pr-5 font-mono text-[12.5px]")}>
                  {k}
                </td>
                <td className={pvTd}>
                  {show ? (
                    <span className="font-mono text-[12px] text-accent">
                      {v}
                    </span>
                  ) : (
                    <span className="tracking-[1px] text-muted">
                      ••••••••••••••
                    </span>
                  )}
                </td>
                <td className={cn(pvTd, "text-muted")}>{ver}</td>
                <td className={cn(pvTd, "text-muted")}>{t}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
