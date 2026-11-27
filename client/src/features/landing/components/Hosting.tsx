import { Link } from "react-router-dom";
import { button, cn } from "@/components/ui";
import { tag, wrap } from "./styles";

const hostCol =
  "flex flex-col gap-[14px] pt-9 pr-[clamp(0px,3vw,44px)] pb-2 pl-0";

const hostTitle = "text-[24px] font-semibold tracking-[-0.02em]";

const hostList =
  "m-0 mb-2 grid list-none gap-2 p-0 text-[14.5px] text-ink2 *:before:mr-[10px] *:before:text-accent *:before:content-['✓']";

const hostBtn = "mt-auto self-start";

export function Hosting({
  signedIn,
  start,
}: {
  signedIn: boolean | undefined;
  start: string;
}) {
  return (
    <section
      className="border-t border-t-line py-[clamp(64px,9vw,112px)]"
      id="hosting"
    >
      <div className={wrap}>
        <span className={tag}>CLOUD OR SELF-HOSTED</span>
        <h2 className="mt-[14px] max-w-[20ch] text-[clamp(32px,4.6vw,54px)] leading-[1.04] font-bold tracking-[-0.02em]">
          Same product. You choose where it runs.
        </h2>
        <p className="mt-[18px] max-w-[56ch] text-[16.5px] text-ink2">
          Start in a minute on the hosted workspace, or keep everything on your
          own infrastructure. The code is the same, so you can move between
          them.
        </p>
        <div className="mt-14 grid grid-cols-2 gap-0 border-t border-t-line2 max-[960px]:grid-cols-[1fr]">
          <div className={hostCol}>
            <h3 className={hostTitle}>Hosted workspace</h3>
            <p className="text-ink2">
              Sign up and you get your own workspace with projects,
              environments, tokens and an audit log. Nothing to install.
            </p>
            <ul className={hostList}>
              <li>Free demo, no card needed</li>
              <li>Your own isolated workspace and encryption keys</li>
              <li>Same CLI and API as self-hosted</li>
            </ul>
            <Link
              className={button({
                variant: "primary",
                context: "site",
                className: hostBtn,
              })}
              to={start}
            >
              {signedIn ? "Open dashboard" : "Create free workspace"}
            </Link>
          </div>
          <div
            className={cn(
              hostCol,
              "border-l border-l-line2 pr-0 pl-[clamp(24px,4vw,56px)] max-[960px]:mt-7 max-[960px]:border-t max-[960px]:border-l-0 max-[960px]:border-t-line2 max-[960px]:pl-0",
            )}
          >
            <h3 className={hostTitle}>Self-hosted</h3>
            <p className="text-ink2">
              Run the whole stack with Docker. Your data, your keys and your
              network, with HTTPS from Caddy in production.
            </p>
            <pre className="m-0 overflow-x-auto border-l-2 border-l-accent py-1 pr-0 pl-5 font-mono text-[13.5px] leading-[1.8] text-[#cfd3da] light:text-ink2">{`git clone https://github.com/saravana-devx/vaultly.git
cd vaultly
make up`}</pre>
            <ul className={hostList}>
              <li>PostgreSQL, Redis, Kafka and OpenBao included</li>
              <li>Encrypted, passphrase-protected backups</li>
            </ul>
            <a
              className={button({ context: "site", className: hostBtn })}
              href="https://github.com/saravana-devx/vaultly"
              target="_blank"
              rel="noreferrer"
            >
              View on GitHub
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
