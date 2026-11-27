import { Link } from "react-router-dom";
import { button, cn } from "@/components/ui";
import { wrap } from "./styles";

export function FinalCta({
  signedIn,
  start,
}: {
  signedIn: boolean | undefined;
  start: string;
}) {
  return (
    <section className="border-t border-t-line pt-[clamp(80px,11vw,136px)] pb-[clamp(64px,9vw,112px)]">
      <div
        className={cn(
          wrap,
          "grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] items-end justify-between gap-10 max-[960px]:grid-cols-[1fr] max-[960px]:items-start",
        )}
      >
        <div>
          <h2 className="max-w-[14ch] text-[clamp(40px,6vw,78px)] leading-none font-bold tracking-[-0.035em]">
            Get the secrets out of Slack.
          </h2>
          <p className="mt-5 max-w-[46ch] text-[17px] leading-[1.6] text-ink2">
            Start in a minute on the hosted workspace, or run the same product
            on your own server with one command.
          </p>
        </div>
        <div className="flex flex-wrap justify-end gap-[10px] max-[960px]:justify-start">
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
      </div>
    </section>
  );
}
