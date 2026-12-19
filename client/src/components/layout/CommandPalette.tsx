import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { useNavigate } from "react-router-dom";
import { Avatar, Icon, useScrollLock } from "@/components/ui";
import { cn, kbd } from "@/components/ui";
import type { Row } from "@/lib/types";

interface PaletteItem {
  id: string;
  kind: string;
  label: string;
  desc: string;
  icon?: string;
  avatar?: string;
  run: () => void;
  group?: string;
}

const SCOPES: [string, string][] = [
  ["all", "All"],
  ["Page", "Pages"],
  ["Action", "Actions"],
  ["Project", "Projects"],
];
const RECENT_KEY = "vaultly-recent";

// the palette's own key caps (lighter weight, roomier than the global kbd)
const palKbd = cn(
  kbd,
  "rounded-[6px] border-b px-[7px] py-[2px] [font:11.5px_var(--mono)]",
);
const footKbd = cn(palKbd, "mr-[3px]");

const readRecent = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
  } catch {
    return [];
  }
};
const saveRecent = (id: string) => {
  try {
    localStorage.setItem(
      RECENT_KEY,
      JSON.stringify([id, ...readRecent().filter((x) => x !== id)].slice(0, 4)),
    );
  } catch {
    /* not remembered */
  }
};

export default function CommandPalette({
  open,
  onClose,
  projects,
  admin,
  agents,
  onAskDocs,
}: {
  open: boolean;
  onClose: () => void;
  projects: Row[];
  admin: boolean;
  agents: boolean;
  onAskDocs?: () => void;
}) {
  const nav = useNavigate();
  useScrollLock(open);
  const [q, setQ] = useState("");
  const [scope, setScope] = useState("all");
  const [idx, setIdx] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);

  const items = useMemo<PaletteItem[]>(() => {
    const go = (to: string) => () => nav(to);
    const pages = [
      {
        id: "p:overview",
        kind: "Page",
        label: "Overview",
        desc: "Your workspace at a glance",
        icon: "home",
        run: go("/dashboard"),
      },
      {
        id: "p:projects",
        kind: "Page",
        label: "All projects",
        desc: "Browse every project",
        icon: "layers",
        run: go("/dashboard/projects"),
      },
      {
        id: "p:members",
        kind: "Page",
        label: "Members",
        desc: "People and their access",
        icon: "users",
        run: go("/dashboard/members"),
      },
      ...(agents
        ? [
            {
              id: "p:agents",
              kind: "Page",
              label: "AI agents",
              desc: "Ask for a report and approve the secret it needs",
              icon: "bot",
              run: go("/dashboard/agents"),
            },
          ]
        : []),
      {
        id: "p:scanner",
        kind: "Page",
        label: "Leak scanner",
        desc: "Find secrets that were left in a file",
        icon: "shield",
        run: go("/dashboard/scanner"),
      },
      ...(admin
        ? [
            {
              id: "p:audit",
              kind: "Page",
              label: "Audit log",
              desc: "Who did what, and when",
              icon: "log",
              run: go("/dashboard/audit"),
            },
          ]
        : []),
      {
        id: "p:settings",
        kind: "Page",
        label: "Settings",
        desc: "Your account, tokens and backups",
        icon: "cog",
        run: go("/dashboard/settings"),
      },
      ...(onAskDocs
        ? [
            {
              id: "p:assistant",
              kind: "Action",
              label: "Ask the docs",
              desc: "Get an answer about how Vaultly works",
              icon: "sparkles",
              run: onAskDocs,
            },
          ]
        : []),
      {
        id: "p:docs",
        kind: "Page",
        label: "Documentation",
        desc: "Quickstart, CLI and API",
        icon: "book",
        run: () => window.open("/docs", "_blank", "noopener"),
      },
    ];
    const actions = admin
      ? [
          {
            id: "a:project",
            kind: "Action",
            label: "Create project",
            desc: "Start a new set of secrets",
            icon: "plus",
            run: go("/dashboard/projects?new=1"),
          },
          {
            id: "a:invite",
            kind: "Action",
            label: "Invite a member",
            desc: "Send an invitation by email",
            icon: "users",
            run: go("/dashboard/members?invite=1"),
          },
        ]
      : [];
    const proj = projects.map((p): PaletteItem => ({
      id: `j:${p.id}`,
      kind: "Project",
      label: p.name,
      avatar: p.name,
      desc: `${p.secret_count} secret${p.secret_count === 1 ? "" : "s"} · ${p.environments.length} environment${p.environments.length === 1 ? "" : "s"}`,
      run: go(`/dashboard/projects/${p.id}`),
    }));
    return [...actions, ...pages, ...proj];
  }, [projects, admin, agents, onAskDocs, nav]);

  // With nothing typed: Recent first, then the rest in groups. While typing: best matches first.
  const { shown, grouped } = useMemo(() => {
    const t = q.trim().toLowerCase();
    const pool = items.filter((i) => scope === "all" || i.kind === scope);
    if (t) {
      const score = (i: PaletteItem) => {
        const l = i.label.toLowerCase();
        return l.startsWith(t)
          ? 0
          : l.split(/[\s-_/]+/).some((w) => w.startsWith(t))
            ? 1
            : l.includes(t)
              ? 2
              : i.desc.toLowerCase().includes(t)
                ? 3
                : 9;
      };
      return {
        shown: pool
          .map((i): [number, PaletteItem] => [score(i), i])
          .filter(([s]) => s < 9)
          .sort((a, b) => a[0] - b[0])
          .map(([, i]) => i),
        grouped: false,
      };
    }
    const recent =
      scope === "all"
        ? readRecent()
            .map((id) => pool.find((i) => i.id === id))
            .filter((i): i is PaletteItem => Boolean(i))
            .map((i) => ({ ...i, group: "Recent" }))
        : [];
    const rest = pool
      .filter((i) => !recent.some((r) => r.id === i.id))
      .map((i) => ({
        ...i,
        group:
          i.kind === "Page"
            ? "Go to"
            : i.kind === "Action"
              ? "Actions"
              : "Projects",
      }));
    return { shown: [...recent, ...rest], grouped: true };
  }, [items, q, scope]);

  useEffect(() => {
    if (open) {
      setQ("");
      setScope("all");
      setIdx(0);
      setTimeout(() => input.current?.focus(), 0);
    }
  }, [open]);
  useEffect(() => {
    setIdx(0);
  }, [q, scope]);
  useEffect(() => {
    list.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [idx]);
  if (!open) return null;

  const choose = (it?: PaletteItem) => {
    if (!it) return;
    saveRecent(it.id);
    onClose();
    it.run();
  };
  const cycleScope = (dir: number) => {
    const i = SCOPES.findIndex(([k]) => k === scope);
    setScope(SCOPES[(i + dir + SCOPES.length) % SCOPES.length][0]);
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIdx((i) => Math.min(i + 1, shown.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(shown[idx]);
    } else if (e.key === "Tab") {
      e.preventDefault();
      cycleScope(e.shiftKey ? -1 : 1);
    } else if (e.key === "Escape") onClose();
  };

  let last = "";
  return (
    <div
      data-overlay
      className="fixed inset-0 z-50 grid animate-fade [align-items:start] justify-items-center overscroll-contain bg-[rgba(5,8,12,0.55)] p-5 pt-[11vh] backdrop-blur-[6px] max-[640px]:pt-[6vh] light:bg-[rgba(20,35,42,0.38)]"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="w-[min(680px,100%)] animate-[rise_0.14s] overflow-hidden rounded-[18px] border border-line2 bg-surface [box-shadow:0_40px_100px_-20px_rgba(0,0,0,0.65),0_0_0_1px_rgba(255,255,255,0.03)] light:[box-shadow:0_40px_100px_-24px_rgba(20,35,42,0.45)]"
        role="dialog"
        aria-label="Command palette"
      >
        <div className="flex h-[66px] items-center gap-[14px] px-[22px] text-muted max-[640px]:h-[58px]">
          <Icon name="search" size={20} />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKey}
            placeholder="Search or jump to…"
            spellCheck={false}
            aria-label="Search"
            className="flex-1 border-0 bg-transparent text-[19px] tracking-[-0.01em] text-ink [outline:0] placeholder:text-muted max-[640px]:text-[17px]"
          />
          <kbd className={palKbd}>esc</kbd>
        </div>
        <div
          className="flex gap-[6px] border-b border-line px-[18px] pb-3"
          role="tablist"
          aria-label="Filter results"
        >
          {SCOPES.map(([key, label]) => (
            <button
              key={key}
              role="tab"
              aria-selected={scope === key}
              className={cn(
                "h-7 cursor-pointer rounded-full border border-transparent bg-transparent px-3 py-0 text-[13px] text-muted [transition:background_0.12s,color_0.12s] hover:text-ink",
                scope === key &&
                  "bg-accent-soft font-medium text-accent hover:text-accent",
              )}
              onClick={() => {
                setScope(key);
                input.current?.focus();
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <div
          className="max-h-[min(430px,56vh)] overflow-y-auto px-[10px] pt-2 pb-[10px]"
          ref={list}
        >
          {shown.length === 0 && (
            <div className="grid justify-items-center gap-[6px] px-5 py-[44px] text-center text-muted">
              <Icon name="search" size={22} />
              <b className="mt-[6px] text-[15px] font-medium text-ink">
                Nothing found for “{q}”
              </b>
              <span className="text-[13px]">
                Try a project name, or press Tab to change the filter.
              </span>
            </div>
          )}
          {shown.map((it, i) => {
            const head =
              grouped && it.group !== last ? (
                <div className="px-3 pt-3 pb-[6px] text-[11.5px] tracking-[0.07em] text-muted uppercase">
                  {(last = it.group ?? "")}
                </div>
              ) : null;
            return (
              <div key={it.id + (it.group || "")}>
                {head}
                <button
                  className="group relative flex w-full cursor-pointer items-center gap-[14px] rounded-[12px] border-0 bg-transparent px-3 py-[9px] text-left text-ink data-[active=true]:bg-hover data-[active=true]:before:absolute data-[active=true]:before:top-[10px] data-[active=true]:before:bottom-[10px] data-[active=true]:before:left-0 data-[active=true]:before:w-[3px] data-[active=true]:before:rounded-[3px] data-[active=true]:before:bg-[#1bd488] data-[active=true]:before:content-['']"
                  data-active={i === idx}
                  onMouseEnter={() => setIdx(i)}
                  onClick={() => choose(it)}
                >
                  <span className="grid size-9 flex-none place-items-center rounded-[10px] border border-line bg-bg2 text-ink2 group-data-[active=true]:border-transparent group-data-[active=true]:bg-accent-soft group-data-[active=true]:text-accent">
                    {it.avatar ? (
                      <Avatar name={it.avatar} size={30} square />
                    ) : (
                      <Icon name={it.icon} size={17} />
                    )}
                  </span>
                  <span className="grid min-w-0 flex-1 leading-[1.3]">
                    <b className="truncate text-[14.5px] font-medium">
                      {it.label}
                    </b>
                    <small className="truncate text-[12.5px] text-muted">
                      {it.desc}
                    </small>
                  </span>
                  <span className="rounded-full border border-line px-[9px] py-[2px] text-[11.5px] text-muted max-[640px]:hidden">
                    {it.kind}
                  </span>
                  <span className="text-muted opacity-0 [transition:opacity_0.1s] group-data-[active=true]:text-accent group-data-[active=true]:opacity-100">
                    <Icon name="right" size={14} />
                  </span>
                </button>
              </div>
            );
          })}
        </div>
        <div className="flex items-center gap-[18px] border-t border-line bg-bg2 px-5 py-[11px] text-[12.5px] text-muted">
          <span>
            <kbd className={footKbd}>↑</kbd>
            <kbd className={footKbd}>↓</kbd> move
          </span>
          <span>
            <kbd className={footKbd}>↵</kbd> open
          </span>
          <span>
            <kbd className={footKbd}>tab</kbd> filter
          </span>
          <em className="ml-auto not-italic">
            {shown.length} result{shown.length === 1 ? "" : "s"}
          </em>
        </div>
      </div>
    </div>
  );
}
