import { useEffect, useRef, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useAgentStatus } from "@/features/agents";
import { useProjects } from "@/features/projects";
import { useAuth } from "@/features/auth";
import {
  Avatar,
  Icon,
  Logo,
  Menu,
  ThemeToggle,
  currentTheme,
  flipTheme,
  hue,
} from "@/components/ui";
import CommandPalette from "./CommandPalette";
import { button, cn, iconButton, kbd, spinner } from "@/components/ui";
import type { Row } from "@/lib/types";

const SIDE_LIMIT = 8;

/**
 * The app's root scope (data-scope="app" switches the colour tokens). The descendant rules use
 * :where() so they have no specificity: any class on a page element still wins over them.
 */
export const APP_SCOPE =
  "grid h-dvh min-h-0 grid-cols-[236px_minmax(0,1fr)] overflow-hidden bg-bg font-app text-[14px] tracking-[-0.003em] [font-feature-settings:normal] max-[960px]:h-auto max-[960px]:grid-cols-1 max-[960px]:overflow-visible [:where(&)_:where(button,input,select,textarea)]:[font-family:inherit] [:where(&)_:where(h1,h2,h3)]:tracking-[-0.015em]";

// sidebar links: all share navBase; the active one is static (hover changes nothing on it)
const navBase =
  "flex h-[30px] items-center gap-[10px] rounded-[6px] px-[10px] text-[13.5px] font-[450] text-ink2 [&>svg]:text-muted light:[&>svg]:text-[#5b747c]";
const navIdle = "hover:bg-hover hover:text-ink light:hover:[&>svg]:text-slate";
const navActive =
  "bg-hover text-ink [&>svg]:text-accent light:bg-[#fbfcfc] light:text-slate light:[box-shadow:0_1px_2px_rgba(20,35,42,0.08),0_0_0_1px_#e0e5e9] light:[&>svg]:text-[#1a9d68]";
const navProject = "h-7 min-w-0 gap-[9px] text-[13px]";
const navCollapsed = "w-[42px] justify-center p-0";
const navHead =
  "flex items-center justify-between px-[10px] pt-[18px] pb-[6px] text-[11px] font-medium tracking-[0.06em] text-muted uppercase";
// workspace and profile cards in the sidebar
const card =
  "flex items-center gap-[10px] border border-line bg-surface px-[10px] py-2 [transition:border-color_0.12s] [&>svg]:flex-none [&>svg]:text-muted";
const cardOpen = "light:bg-[#fbfcfc] [button:hover>&]:border-line2";
const cardCollapsed =
  "justify-center border-transparent bg-transparent p-[6px] [&>svg]:hidden";
const isMac =
  typeof navigator !== "undefined" && /Mac/i.test(navigator.platform);

// onAskDocs opens the docs assistant; it is undefined when the server has none.
export default function Shell({ onAskDocs }: { onAskDocs?: () => void }) {
  const { user, orgs, orgId, org, switchOrg, logout } = useAuth();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const scroller = useRef<HTMLDivElement>(null);
  // every page opens at the top, like a fresh page load
  useEffect(() => {
    scroller.current?.scrollTo(0, 0);
  }, [pathname]);
  const { data: projects = [] } = useProjects(orgId ?? undefined);
  const agents = useAgentStatus().data?.enabled ?? false;
  const [palette, setPalette] = useState(false);
  // Phones and small tablets: the sidebar becomes a drawer that slides in from the left.
  const [navOpen, setNavOpen] = useState(false);
  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);
  useEffect(() => {
    if (!navOpen) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navOpen]);
  const [theme, setTheme] = useState(currentTheme);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("vaultly-sidebar") === "collapsed";
    } catch {
      return false;
    }
  });
  const toggleSidebar = () =>
    setCollapsed((c) => {
      try {
        localStorage.setItem("vaultly-sidebar", c ? "open" : "collapsed");
      } catch {
        /* remembered only when storage works */
      }
      return !c;
    });
  const admin = org?.role === "admin";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // The sidebar lists a few projects; the one you are in is always among them.
  const currentPid = pathname.match(/^\/dashboard\/projects\/([^/?]+)/)?.[1];
  const top = projects.slice(0, SIDE_LIMIT);
  const current = projects.find((p) => p.id === currentPid);
  const sideProjects =
    !current || top.includes(current)
      ? top
      : [...top.slice(0, SIDE_LIMIT - 1), current];
  const c = collapsed;
  const link = ({ isActive }: { isActive: boolean }) =>
    cn(navBase, isActive ? navActive : navIdle, c && navCollapsed);
  const projectLink = ({ isActive }: { isActive: boolean }) =>
    cn(link({ isActive }), navProject, c && navCollapsed);
  const nl = c ? "hidden" : undefined;
  const navH = cn(navHead, c && "hidden max-[960px]:flex");
  return (
    <div
      data-scope="app"
      data-sidebar={c ? "collapsed" : undefined}
      className={cn(
        APP_SCOPE,
        // collapsed also wins on phones (it did before)
        c &&
          "grid-cols-[68px_minmax(0,1fr)] max-[960px]:grid-cols-[68px_minmax(0,1fr)]",
      )}
    >
      {navOpen && (
        <div
          className="hidden max-[960px]:fixed max-[960px]:inset-0 max-[960px]:z-[55] max-[960px]:block max-[960px]:bg-[rgba(4,6,10,0.55)] max-[960px]:backdrop-blur-[2px]"
          onClick={() => setNavOpen(false)}
          aria-hidden="true"
        />
      )}
      <aside
        className={cn(
          // phones: a drawer that slides in from the left
          "static top-0 flex h-dvh w-[236px] flex-col items-stretch gap-[2px] border-r border-line bg-bg2 px-[10px] py-3 max-[960px]:fixed max-[960px]:bottom-0 max-[960px]:left-0 max-[960px]:z-[60] max-[960px]:w-[min(284px,86vw)] max-[960px]:[transform:translateX(-104%)] max-[960px]:overflow-y-auto max-[960px]:[box-shadow:0_0_0_transparent] max-[960px]:[transition:transform_0.22s_ease] light:bg-bg",
          navOpen &&
            "max-[960px]:[transform:none] max-[960px]:[box-shadow:24px_0_60px_rgba(0,0,0,0.35)]",
          c &&
            "w-[68px] items-center px-[10px] max-[960px]:w-[68px] max-[960px]:items-center",
        )}
        aria-label="Navigation"
      >
        <div
          className={cn(
            "flex items-center justify-between gap-2 px-[2px] pt-[2px] pb-3 max-[960px]:p-0",
            c && "flex-col gap-[10px] pb-2 max-[960px]:pb-2",
          )}
        >
          <Link
            to="/dashboard"
            className="inline-flex text-ink"
            aria-label="Vaultly overview"
          >
            <Logo size={26} textClassName={nl} />
          </Link>
          <button
            className={iconButton({ className: "max-[960px]:hidden" })}
            onClick={toggleSidebar}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <Icon name="panel" size={16} />
          </button>
        </div>

        <Menu
          block
          left
          trigger={
            <span
              className={cn(
                card,
                "mb-[6px] rounded-[10px] max-[960px]:m-0 max-[960px]:min-w-0",
                c ? cardCollapsed : cardOpen,
              )}
            >
              <span className="grid size-7 flex-none place-items-center rounded-[8px] bg-ink text-[13px] font-semibold text-bg">
                {org?.name?.[0]?.toUpperCase()}
              </span>
              <span className={cn("grid min-w-0 flex-1 leading-[1.25]", nl)}>
                <b className="truncate text-[13.5px] font-semibold">
                  {org?.name}
                </b>
                <small className="text-[11.5px] text-muted capitalize">
                  {org?.role}
                </small>
              </span>
              <Icon name="updown" size={14} />
            </span>
          }
          items={orgs.map((o) => ({
            label: o.name,
            icon: "layers",
            active: o.id === orgId,
            run: () => {
              switchOrg(o.id);
              nav("/dashboard");
            },
          }))}
        />

        <div className={cn(navH, "pt-[14px]")}>
          <span>General</span>
        </div>
        <NavLink end to="/dashboard" className={link} title="Overview">
          <Icon name="home" />
          <span className={nl}>Overview</span>
        </NavLink>
        <NavLink end to="/dashboard/projects" className={link} title="Projects">
          <Icon name="layers" />
          <span className={nl}>Projects</span>
          {projects.length > 0 && (
            <span
              className={cn(
                "ml-auto text-[11.5px] text-muted tabular-nums",
                nl,
              )}
            >
              {projects.length}
            </span>
          )}
        </NavLink>
        <NavLink to="/dashboard/members" className={link} title="Members">
          <Icon name="users" />
          <span className={nl}>Members</span>
        </NavLink>
        <div className={navH}>
          <span>Security</span>
        </div>
        {agents && (
          <NavLink to="/dashboard/agents" className={link} title="AI agents">
            <Icon name="bot" />
            <span className={nl}>AI agents</span>
          </NavLink>
        )}
        <NavLink to="/dashboard/scanner" className={link} title="Leak scanner">
          <Icon name="shield" />
          <span className={nl}>Leak scanner</span>
        </NavLink>
        {admin && (
          <NavLink to="/dashboard/audit" className={link} title="Audit log">
            <Icon name="log" />
            <span className={nl}>Audit log</span>
          </NavLink>
        )}

        {projects.length > 0 && (
          <div className={navH}>
            <span>Projects</span>
            {admin && (
              <Link
                to="/dashboard/projects?new=1"
                className="inline-grid size-5 place-items-center rounded-[5px] text-muted hover:bg-hover hover:text-ink light:hover:bg-[rgba(20,35,42,0.06)]"
                title="New project"
                aria-label="New project"
              >
                <Icon name="plus" size={14} />
              </Link>
            )}
          </div>
        )}
        <div
          className={cn(
            "grid max-h-[38vh] min-h-0 gap-px overflow-y-auto overscroll-contain pb-2 max-[960px]:max-h-none",
            c && "hidden max-[960px]:grid",
          )}
        >
          {sideProjects.map((p) => (
            <NavLink
              key={p.id}
              to={`/dashboard/projects/${p.id}`}
              className={projectLink}
              title={p.name}
            >
              <i
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 3,
                  background: `hsl(${hue(p.name)} 60% 58%)`,
                  flex: "none",
                  margin: "0 5px 0 4px",
                }}
              />
              <span className="min-w-0 flex-1 truncate">{p.name}</span>
            </NavLink>
          ))}
          {projects.length > SIDE_LIMIT && (
            <Link
              to="/dashboard/projects"
              className={cn(
                projectLink({ isActive: false }),
                "pl-[26px] text-muted",
                c && navCollapsed,
              )}
            >
              View all {projects.length} projects
              <Icon name="right" size={13} />
            </Link>
          )}
        </div>

        <div
          className={cn(
            "mt-auto grid grid-cols-[minmax(0,1fr)] gap-[2px] max-[960px]:flex-wrap max-[960px]:items-center [&>*]:min-w-0",
            c && "w-full justify-items-center",
          )}
        >
          <div className={navH}>
            <span>Support</span>
          </div>
          <a
            // the external-link icon stays muted, also on hover
            className={cn(
              link({ isActive: false }),
              "light:hover:[&>svg:last-child]:text-muted",
            )}
            href="/docs"
            target="_blank"
            rel="noreferrer"
            title="Documentation"
          >
            <Icon name="book" />
            <span className={nl}>Documentation</span>
            <Icon
              name="external"
              size={13}
              className={cn("ml-auto opacity-70", nl)}
            />
          </a>
          <NavLink to="/dashboard/settings" className={link} title="Settings">
            <Icon name="cog" />
            <span className={nl}>Settings</span>
          </NavLink>

          <div className="mt-2 block items-center gap-[10px] rounded-[12px] border-0 bg-transparent p-0 max-[960px]:mt-[10px] max-[960px]:border max-[960px]:border-line max-[960px]:px-[10px] max-[960px]:py-[9px]">
            <Menu
              block
              left
              up
              trigger={
                <span
                  className={cn(
                    card,
                    "rounded-[12px]",
                    c ? cardCollapsed : cardOpen,
                  )}
                >
                  <Avatar name={user?.name} size={32} />
                  <span
                    className={cn("block min-w-0 flex-1 leading-[1.25]", nl)}
                  >
                    <b className="block truncate text-[13px] font-semibold">
                      {user?.name}
                    </b>
                    <span className="block truncate text-[11.5px] text-muted normal-case">
                      {user?.email}
                    </span>
                  </span>
                  <Icon name="updown" size={14} />
                </span>
              }
              items={[
                {
                  label: "Settings",
                  icon: "cog",
                  run: () => nav("/dashboard/settings"),
                },
                {
                  label: theme === "light" ? "Dark mode" : "Light mode",
                  icon: theme === "light" ? "moon" : "sun",
                  run: () => setTheme(flipTheme()),
                },
                {
                  label: "Sign out",
                  icon: "out",
                  danger: true,
                  run: async () => {
                    await logout();
                    nav("/");
                  },
                },
              ]}
            />
          </div>
        </div>
      </aside>

      <div
        className="flex h-dvh min-h-0 min-w-0 scroll-pt-[60px] flex-col overflow-x-hidden overflow-y-auto overscroll-contain max-[960px]:h-auto max-[960px]:overflow-visible locked:overflow-hidden max-[960px]:locked:overflow-hidden"
        ref={scroller}
      >
        <header className="sticky top-0 z-[15] flex h-[52px] flex-none items-center gap-3 border-b border-line bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] px-[clamp(20px,3vw,40px)] backdrop-blur-[10px] max-[960px]:px-4">
          <button
            className={iconButton({
              className: "hidden max-[960px]:-ml-[6px] max-[960px]:inline-grid",
            })}
            onClick={() => setNavOpen(true)}
            aria-label="Open menu"
            aria-expanded={navOpen}
          >
            <Icon name="panel" size={18} />
          </button>
          <Link
            to="/dashboard"
            className="hidden max-[960px]:inline-flex max-[960px]:items-center"
            aria-label="Vaultly overview"
          >
            <Logo size={24} textClassName={cn("max-[960px]:hidden", nl)} />
          </Link>
          <button
            className="flex h-8 w-[min(380px,100%)] cursor-pointer items-center gap-[9px] rounded-[7px] border border-line2 bg-surface py-0 pr-2 pl-[11px] text-left text-[13px] text-muted hover:border-[#3a3a42] hover:text-ink2 max-[960px]:w-9 max-[960px]:min-w-0 max-[960px]:flex-none max-[960px]:justify-center max-[960px]:p-0 light:hover:border-[#45828b] light:[&>svg]:text-[#5b747c]"
            onClick={() => setPalette(true)}
          >
            <Icon name="search" size={15} />
            <span className="flex-1 truncate max-[960px]:hidden">
              Search projects, pages, actions…
            </span>
            <kbd className={cn(kbd, "max-[960px]:hidden")}>
              {isMac ? "⌘" : "Ctrl"} K
            </kbd>
          </button>
          <div style={{ flex: 1 }} />
          <ThemeToggle />
          {admin && (
            <Menu
              trigger={
                <span className={button({ variant: "primary", size: "sm" })}>
                  <Icon name="plus" size={14} /> New
                </span>
              }
              items={[
                {
                  label: "Project",
                  icon: "layers",
                  run: () => nav("/dashboard/projects?new=1"),
                },
                {
                  label: "Invite member",
                  icon: "users",
                  run: () => nav("/dashboard/members?invite=1"),
                },
              ]}
            />
          )}
        </header>
        <main className="mx-auto w-full max-w-[1760px] flex-[1_0_auto] px-[clamp(20px,3vw,40px)] pt-0 pb-[72px]">
          {orgId ? (
            <Outlet key={orgId} />
          ) : (
            <div className={spinner} style={{ margin: 40 }} />
          )}
        </main>
      </div>
      <CommandPalette
        open={palette}
        onClose={() => setPalette(false)}
        projects={projects}
        admin={admin}
        agents={agents}
        onAskDocs={onAskDocs}
      />
    </div>
  );
}
