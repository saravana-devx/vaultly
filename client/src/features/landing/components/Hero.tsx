import { Link } from "react-router-dom";
import { button, cn } from "@/components/ui";
import { wrap } from "./styles";

export function Hero({
  signedIn,
  start,
}: {
  signedIn: boolean | undefined;
  start: string;
}) {
  return (
    <section className="relative overflow-visible pt-[clamp(64px,9vw,104px)] pb-[clamp(24px,4vw,48px)] text-center before:pointer-events-none before:absolute before:inset-x-0 before:-top-[240px] before:h-[760px] before:bg-[radial-gradient(ellipse_at_50%_0,rgba(16,185,129,0.22),transparent_62%)] before:content-['']">
      <div className={cn(wrap, "relative")}>
        <div className="mb-7 inline-flex items-center gap-[9px] rounded-[99px] border border-line2 bg-surface py-[5px] pr-[14px] pl-[6px] text-[13px] text-ink2">
          <b className="rounded-[99px] bg-accent-soft px-[9px] py-px text-[12px] font-semibold text-accent">
            Free
          </b>{" "}
          Hosted workspace, or run it yourself
        </div>
        <h1 className="mx-auto mb-6 max-w-[880px] text-[clamp(40px,6.6vw,74px)] leading-[1.04] font-extrabold tracking-[-0.04em]">
          Stop leaking secrets.{" "}
          <span className="bg-[linear-gradient(90deg,#34d399,#38bdf8)] bg-clip-text text-transparent light:bg-[linear-gradient(90deg,#2f6f7a,#1bd488)]">
            Start shipping securely.
          </span>
        </h1>
        <p className="mx-auto mb-[34px] max-w-[640px] text-[clamp(16px,1.7vw,19px)] leading-[1.6] text-ink2">
          Vaultly is the home for your API keys, database passwords and
          environment variables. Encrypted, versioned, and audited across every
          environment. Use the hosted workspace, or run the same code on your
          own server.
        </p>
        <div className="flex flex-wrap justify-center gap-[10px]">
          <Link
            className={button({
              variant: "primary",
              size: "lg",
              context: "site",
            })}
            to={start}
          >
            {signedIn ? "Open dashboard" : "Create free workspace"}
          </Link>
          <a
            className={button({ size: "lg", context: "site" })}
            href="#hosting"
          >
            Self-host it
          </a>
        </div>
        <div
          className="relative mx-auto mt-[clamp(44px,6vw,64px)] max-w-[760px] pl-[26px] text-left before:absolute before:top-[6px] before:bottom-[6px] before:left-0 before:w-[2px] before:rounded-[2px] before:bg-[linear-gradient(var(--accent),transparent)] before:content-['']"
          aria-label="Example commands"
        >
          <pre className="m-0 overflow-x-auto font-mono [font-feature-settings:normal] text-[14px] leading-[1.95] text-ink2">
            <span className="text-[#6b7b8f] light:text-muted">$ </span>
            <span className="text-[#34d399] light:text-accent">vaultly</span>
            {` pull --format dotenv
`}
            <span className="text-[#6b7b8f] light:text-muted">{`# fetched 4 secrets from production /`}</span>
            {`
DATABASE_URL=`}
            <span className="text-[#fbbf24] light:text-warn">
              postgres://app:••••••••@db:5432/app
            </span>
            {`
STRIPE_KEY=`}
            <span className="text-[#fbbf24] light:text-warn">
              sk_live_••••••••••••
            </span>
            {`
JWT_SECRET=`}
            <span className="text-[#fbbf24] light:text-warn">
              ••••••••••••••••••••
            </span>
            {`

`}
            <span className="text-[#6b7b8f] light:text-muted">$ </span>
            <span className="text-[#34d399] light:text-accent">vaultly</span>
            {` run -- node server.js
`}
            <span className="text-[#60a5fa] light:text-info">▸</span>
            {` injected 4 secrets · listening on :3000`}
          </pre>
        </div>
      </div>
    </section>
  );
}
