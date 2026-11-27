import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { cn } from "@/components/ui";
import {
  AuditRow,
  CliRow,
  HistoryRow,
  OrganizeRow,
} from "../components/FeatureRows";
import { wrap } from "../components/styles";
import { Preview } from "../components/Preview";
import { Footer } from "../components/Footer";
import { Hosting } from "../components/Hosting";
import { Faq } from "../components/Faq";
import { Hero } from "../components/Hero";
import { Security } from "../components/Security";
import { NavBar } from "../components/NavBar";
import { FinalCta } from "../components/FinalCta";

const checkMask = {
  "--check": `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12l5 5 9-10'/%3E%3C/svg%3E")`,
} as CSSProperties;

export default function Landing({ signedIn }: { signedIn?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const start = signedIn ? "/dashboard" : "/register";
  return (
    <div data-scope="landing" className="[&_[id]]:scroll-mt-[76px]">
      <NavBar signedIn={signedIn} scrolled={scrolled} />

      <Hero signedIn={signedIn} start={start} />

      <section className="pt-[clamp(40px,6vw,72px)]">
        <div className={wrap}>
          <Preview />
        </div>
      </section>

      <section className="border-b border-b-line py-11">
        <div
          className={cn(
            wrap,
            "flex flex-wrap items-center justify-between gap-9",
          )}
        >
          <p className="max-w-[26ch] text-[13px] text-muted">
            Any language, any script, through the CLI or REST API.
          </p>
          <ul className="m-0 flex list-none flex-wrap gap-[clamp(18px,3.4vw,44px)] p-0 font-medium tracking-[-0.01em] text-ink2">
            <li>Node.js</li>
            <li>Go</li>
            <li>Python</li>
            <li>Docker</li>
            <li>Bash</li>
          </ul>
        </div>
      </section>

      <div className={wrap} id="product" style={checkMask}>
        <OrganizeRow />

        <HistoryRow />

        <CliRow />

        <AuditRow />
      </div>

      <Hosting signedIn={signedIn} start={start} />

      <Security start={start} />

      <Faq />

      <FinalCta signedIn={signedIn} start={start} />

      <Footer start={start} />
    </div>
  );
}
