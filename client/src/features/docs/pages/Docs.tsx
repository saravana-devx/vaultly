import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useAuth } from "@/features/auth";
import { button, cn } from "@/components/ui";
import { Icon, Logo, ThemeToggle } from "@/components/ui";
import { PAGES } from "@/features/docs/content/pages";

const GITHUB = "https://github.com/saravana-devx/vaultly";
const GROUPS = [
  "Getting started",
  "Concepts",
  "Guides",
  "Reference",
  "Operations",
];

// Links in the sidebar and in "On this page".
const sideLink = (on: boolean) =>
  cn(
    "border-l-2 border-l-line px-3 text-ink2",
    on && "border-l-[#1bd488] font-medium text-ink light:border-l-[#1a9d68]",
  );
const navLink = (on: boolean) =>
  cn(
    sideLink(on),
    "py-[7px] [transition:color_.12s,border-color_.12s] max-[860px]:rounded-[99px] max-[860px]:border max-[860px]:border-line max-[860px]:py-[5px]",
    on && "max-[860px]:border-[#1bd488]",
  );
const label =
  "px-3 pt-0 pb-[10px] text-[11.5px] tracking-[0.08em] text-muted uppercase";
const group =
  "mb-5 grid gap-[2px] max-[860px]:flex max-[860px]:flex-wrap max-[860px]:gap-[6px]";
const groupLabel = cn(label, "max-[860px]:w-full max-[860px]:p-[0_0_2px]");
// Docs links: accent coloured, underlined on hover.
const docLink = "text-accent hover:underline light:text-[#2a6e78]";

const slugify = (t: string) =>
  t
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export default function Docs() {
  const { user } = useAuth();
  const { slug = "introduction" } = useParams();
  const idx = PAGES.findIndex((p) => p.slug === slug);
  const page = PAGES[idx];
  const [q, setQ] = useState("");
  const [toc, setToc] = useState<{ id: string; text: string }[]>([]);
  const [active, setActive] = useState("");
  const article = useRef<HTMLElement>(null);

  // Opening a page starts at the top; headings get ids so the "on this page" links can jump to them.
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = page ? `${page.title} · Vaultly docs` : "Vaultly docs";
    const heads = [
      ...(article.current?.querySelectorAll("h2") || []),
    ] as HTMLElement[];
    heads.forEach((h) => {
      h.id = slugify(h.textContent || "");
    });
    setToc(heads.map((h) => ({ id: h.id, text: h.textContent || "" })));
    setActive(heads[0]?.id || "");
    if (!heads.length) return undefined;
    const seen = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => seen.set(e.target.id, e.isIntersecting));
        const first = heads.find((h) => seen.get(h.id));
        if (first) setActive(first.id);
      },
      { rootMargin: "-80px 0px -65% 0px" },
    );
    heads.forEach((h) => io.observe(h));
    return () => io.disconnect();
  }, [slug, page]);

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return null;
    return PAGES.filter((p) =>
      `${p.title} ${p.summary} ${p.keywords || ""}`.toLowerCase().includes(t),
    );
  }, [q]);

  if (!page) return <Navigate to="/docs/introduction" replace />;
  const prev = PAGES[idx - 1],
    next = PAGES[idx + 1];

  return (
    <div data-scope="landing">
      <header className="sticky top-0 z-30 border-b border-line bg-[color-mix(in_srgb,var(--bg)_82%,transparent)] [backdrop-filter:saturate(1.4)_blur(12px)]">
        <div className="mx-auto flex h-16 max-w-[1180px] items-center gap-9 px-pad max-[960px]:gap-4">
          <Link to="/" className={cn(docLink, "max-[960px]:[&>span]:flex-1")}>
            <Logo />
          </Link>
          <nav className="flex flex-1 gap-[26px] text-[14px] text-ink2 max-[960px]:hidden [&_a:hover]:text-ink light:[&_a:hover]:text-ink2">
            <Link to="/">Home</Link>
            <Link to="/docs">Docs</Link>
            <a href={GITHUB} target="_blank" rel="noreferrer">
              GitHub
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <Link
                className={button({
                  context: "site",
                  variant: "primary",
                  size: "sm",
                })}
                to="/dashboard"
              >
                Open dashboard
              </Link>
            ) : (
              <>
                <Link
                  className={button({
                    context: "site",
                    variant: "ghost",
                    size: "sm",
                  })}
                  to="/login"
                >
                  Sign in
                </Link>
                <Link
                  className={button({
                    context: "site",
                    variant: "primary",
                    size: "sm",
                  })}
                  to="/register"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1180px] grid-cols-[220px_minmax(0,1fr)_190px] [align-items:start] gap-[clamp(28px,4vw,56px)] px-pad pt-12 pb-20 max-[1100px]:grid-cols-[220px_minmax(0,1fr)] max-[860px]:grid-cols-[1fr] max-[860px]:pt-7">
        <aside
          className="sticky top-[92px] grid max-h-[calc(100vh-112px)] gap-0 overflow-y-auto pr-[6px] text-[14px] max-[860px]:static max-[860px]:flex max-[860px]:max-h-none max-[860px]:flex-wrap"
          aria-label="Documentation"
        >
          <div className="relative mb-[18px] [&>svg]:pointer-events-none [&>svg]:absolute [&>svg]:top-[11px] [&>svg]:left-[11px] [&>svg]:text-muted">
            <Icon name="search" size={14} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search docs"
              aria-label="Search docs"
              className="h-9 w-full rounded-[9px] border border-line2 bg-bg2 py-0 pr-3 pl-8 text-[13.5px] text-ink focus:border-accent focus:outline-none"
            />
          </div>
          {results ? (
            <div className={group}>
              <span className={groupLabel}>
                {results.length ? "Results" : "No matches"}
              </span>
              {results.map((p) => (
                <Link
                  key={p.slug}
                  to={`/docs/${p.slug}`}
                  onClick={() => setQ("")}
                  className={navLink(p.slug === slug)}
                >
                  {p.title}
                </Link>
              ))}
            </div>
          ) : (
            GROUPS.map((g) => (
              <div className={group} key={g}>
                <span className={groupLabel}>{g}</span>
                {PAGES.filter((p) => p.group === g).map((p) => (
                  <Link
                    key={p.slug}
                    to={`/docs/${p.slug}`}
                    className={navLink(p.slug === slug)}
                  >
                    {p.title}
                  </Link>
                ))}
              </div>
            ))
          )}
        </aside>

        <main className="max-w-[740px] min-w-0">
          <article
            ref={article}
            key={slug}
            className={cn(
              // the page body from docs/pages.tsx is plain HTML, styled from here
              "[&_p]:mt-4 [&_p]:text-[15.5px] [&_p]:leading-[1.7] [&_p]:text-ink2",
              "[&>h1+p]:mt-[14px] [&>h1+p]:text-[17.5px] [&>h1+p]:leading-[1.6] [&>h1+p+p]:mt-6",
              "[&_h2]:mt-11 [&_h2]:scroll-mt-[76px] [&_h2]:border-t [&_h2]:border-line [&_h2]:pt-7 [&_h2]:text-[23px] [&_h2]:font-[650] [&_h2]:tracking-[-0.02em]",
              "[&_li]:text-[15.5px] [&_li]:leading-[1.7] [&_li]:text-ink2",
              "[&_ul]:m-[16px_0_0] [&_ul]:grid [&_ul]:list-none [&_ul]:gap-0 [&_ul]:p-0 [&_ul>li]:border-t [&_ul>li]:border-line [&_ul>li]:py-[14px]",
              "[&_ol]:m-[16px_0_6px] [&_ol]:grid [&_ol]:gap-[10px] [&_ol]:pl-[22px] [&_ol>li]:marker:font-mono [&_ol>li]:marker:text-[0.9em] [&_ol>li]:marker:text-muted",
              "[&_b]:text-ink [&_em]:font-medium [&_em]:text-ink [&_em]:not-italic",
              "[&_code]:rounded-[5px] [&_code]:border [&_code]:border-line [&_code]:bg-bg2 [&_code]:px-[6px] [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:whitespace-nowrap [&_code]:text-ink",
              "[&_a]:text-accent light:[&_a]:text-[#2a6e78] [&_a:hover]:underline",
            )}
          >
            <div className="text-[12.5px] font-medium tracking-[0.06em] text-accent uppercase">
              {page.group}
            </div>
            <h1 className="mt-[10px] text-[clamp(32px,4vw,44px)] leading-[1.08] font-bold tracking-[-0.03em]">
              {page.title}
            </h1>
            <p>{page.summary}</p>
            {page.body()}
          </article>

          <nav
            className="mt-14 grid grid-cols-2 gap-[14px] [&_a]:grid [&_a]:gap-1 [&_a]:rounded-xl [&_a]:border [&_a]:border-line2 [&_a]:px-[18px] [&_a]:py-[14px] [&_a]:[transition:border-color_.12s] [&_a:hover]:border-accent [&_a:hover]:underline [&_a:only-child]:col-auto [&_b]:text-[15px] [&_b]:font-semibold [&_b]:text-ink [&_small]:text-[12px] [&_small]:text-muted"
            aria-label="Previous and next page"
          >
            {prev ? (
              <Link to={`/docs/${prev.slug}`}>
                <small>Previous</small>
                <b>{prev.title}</b>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link className="col-[2] text-right" to={`/docs/${next.slug}`}>
                <small>Next</small>
                <b>{next.title}</b>
              </Link>
            ) : (
              <span />
            )}
          </nav>

          <footer className="mt-16 flex justify-between gap-3 border-t border-line pt-[22px] text-[13px] text-muted [&_a]:text-accent light:[&_a]:text-[#2a6e78] [&_a:hover]:underline">
            <span>© {new Date().getFullYear()} Vaultly</span>
            <span>
              <Link to="/">Home</Link> ·{" "}
              <a href={GITHUB} target="_blank" rel="noreferrer">
                Source on GitHub
              </a>
            </span>
          </footer>
        </main>

        <aside
          className="sticky top-[92px] grid gap-px [align-self:start] text-[13px] max-[1100px]:hidden"
          aria-label="On this page"
        >
          {toc.length > 0 && (
            <>
              <span
                className={cn(
                  label,
                  "max-[860px]:w-full max-[860px]:p-[0_0_4px]",
                )}
              >
                On this page
              </span>
              {toc.map((t) => (
                <a
                  key={t.id}
                  href={`#${t.id}`}
                  className={cn(
                    sideLink(active === t.id),
                    "py-[5px] leading-[1.4]",
                  )}
                  onClick={(e) => {
                    e.preventDefault();
                    document
                      .getElementById(t.id)
                      ?.scrollIntoView({ behavior: "smooth", block: "start" });
                    setActive(t.id);
                  }}
                >
                  {t.text}
                </a>
              ))}
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
