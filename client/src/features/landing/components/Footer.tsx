import { Link } from "react-router-dom";
import { Logo, cn } from "@/components/ui";
import { wrap } from "./styles";

const footLink =
  "[display:block] py-[5px] text-[#d6e0e3] [transition:color_0.12s,transform_0.12s] hover:text-[#1bd488] hover:[transform:translateX(2px)]";

const footNav = "grid [align-content:start] gap-1";

const footHead =
  "mb-3 text-[12px] font-medium tracking-[0.08em] text-[#6f8389] uppercase";

/* product preview: a static mock of the app's secrets table */

export function Footer({ start }: { start: string }) {
  return (
    <footer className="relative overflow-hidden bg-[var(--deep,#090d12)] pt-[clamp(56px,7vw,80px)] text-[14.5px] text-[#c3cfd3]">
      <div
        className={cn(
          wrap,
          "grid grid-cols-[1.7fr_repeat(3,minmax(0,1fr))] gap-[clamp(28px,5vw,72px)] pb-14 max-[960px]:grid-cols-[1fr_1fr]",
        )}
      >
        {/* --ink is the Logo's colour: white on the dark footer */}
        <div className="grid [align-content:start] gap-4 [--ink:#fff] max-[960px]:col-[1/-1]">
          <Logo />
          <p className="max-w-[30ch] leading-[1.6] text-[#9fb0b5]">
            Secrets management for teams that ship. Hosted or self-hosted.
          </p>
          <span className="inline-flex items-center gap-[9px] text-[13px] text-[#9fb0b5]">
            <i className="size-[7px] rounded-[50%] bg-[#1bd488] [box-shadow:0_0_0_4px_rgba(27,212,136,0.16)]" />{" "}
            Encrypted at rest · every access audited
          </span>
        </div>
        <nav className={footNav} aria-label="Product">
          <h4 className={footHead}>Product</h4>
          <a className={footLink} href="#product">
            How it works
          </a>
          <a className={footLink} href="#security">
            Security
          </a>
          <a className={footLink} href="#cli">
            CLI &amp; API
          </a>
          <a className={footLink} href="#hosting">
            Cloud &amp; self-host
          </a>
        </nav>
        <nav className={footNav} aria-label="Developers">
          <h4 className={footHead}>Developers</h4>
          <a
            className={footLink}
            href="https://github.com/saravana-devx/vaultly"
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
          <Link className={footLink} to="/docs">
            Documentation
          </Link>
          <Link className={footLink} to="/docs/api">
            API reference
          </Link>
          <a className={footLink} href="#faq">
            FAQ
          </a>
        </nav>
        <nav className={footNav} aria-label="Account">
          <h4 className={footHead}>Account</h4>
          <Link className={footLink} to="/login">
            Sign in
          </Link>
          <Link className={footLink} to="/register">
            Create workspace
          </Link>
        </nav>
      </div>
      <div
        className={cn(
          wrap,
          "relative flex flex-wrap justify-between gap-4 py-[22px] text-[13px] text-[#7f9298] before:absolute before:inset-x-pad before:top-0 before:h-px before:bg-[rgba(255,255,255,0.1)] before:content-['']",
        )}
      >
        <span>© {new Date().getFullYear()} Vaultly</span>
        <span>Built with Go · React · PostgreSQL · Kafka · OpenBao</span>
      </div>
      <div
        className="pointer-events-none h-[clamp(64px,13.5vw,196px)] overflow-hidden text-center select-none"
        aria-hidden="true"
      >
        <span className="[display:block] [transform:translateY(-4%)] text-[clamp(110px,24vw,340px)] leading-none font-extrabold tracking-[-0.06em] text-[rgba(255,255,255,0.055)]">
          Vaultly
        </span>
      </div>
    </footer>
  );
}
