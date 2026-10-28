/**
 * Shared Tailwind class builders for the app-wide controls (buttons, inputs, tabs, tables, badges…).
 *
 * Usage:
 *   import { button, input, tab, tableCell, cn } from "./primitives";
 *   <button className={button({ variant: "primary", size: "sm" })}>Save</button>
 *   <input className={input()} />                       // text input inside the app
 *   <select className={input({ kind: "select" })} />
 *   <button className={tab({ active })} role="tab">…</button>
 *   <Link className={button({ context: "site" })}>…</Link>   // landing / auth / docs / invite pages
 *
 * Every builder takes an optional `className`, merged last with `cn()` so it wins over the defaults.
 * `context` defaults to "app" (inside the signed-in shell, `data-scope="app"`); pass `context: "site"`
 * on the landing, auth, docs and invite pages and in anything rendered outside the shell (toasts,
 * the confirm dialog). The two looked different before (smaller, Geist-sized controls in the app),
 * and still do.
 *
 * Values are copied from the final cascade of the old styles.css, including where the old rules
 * overrode each other (for example: inside the app, hovering any button, even primary or danger,
 * gives the neutral hover colour; `size: "lg"` has no effect inside the app).
 */
import { cva } from "class-variance-authority";
import { cn } from "@/lib/cn";

export { cn };

type Ctx = "app" | "site";
type Opt = { className?: string };

/* ---------------------------------------------------------------- buttons (.btn) */

const buttonCva = cva(
  "inline-flex cursor-pointer items-center justify-center gap-[7px] border border-line2 bg-surface py-0 font-medium whitespace-nowrap text-ink [transition:background_0.12s,border-color_0.12s] disabled:cursor-not-allowed disabled:opacity-[0.55]",
  {
    variants: {
      context: {
        app: "h-8 rounded-[7px] px-3 text-[13px] hover:border-[#3a3a42] hover:bg-[#18181c]",
        site: "h-9 rounded-[8px] px-[14px] text-[13.5px] hover:bg-bg2",
      },
      variant: {
        default: "",
        primary:
          "border-btn bg-btn text-btn-ink hover:border-btn-hover hover:bg-btn-hover",
        danger: "text-danger",
        ghost: "border-transparent bg-transparent",
        solidDanger:
          "border-danger bg-danger font-semibold text-white hover:border-[#ff6f87] hover:bg-[#ff6f87]",
      },
      size: { md: "", sm: "", lg: "" },
      block: { true: "w-full", false: "" },
    },
    compoundVariants: [
      { context: "app", variant: "primary", className: "font-semibold" },
      {
        context: "site",
        variant: "danger",
        className: "hover:border-danger hover:bg-danger-soft",
      },
      { context: "site", variant: "ghost", className: "hover:bg-hover" },
      // app: ghost stays transparent on hover in the dark theme
      {
        context: "app",
        variant: "ghost",
        className: "hover:border-transparent hover:bg-transparent",
      },
      { context: "app", size: "sm", className: "h-7 px-[10px] text-[12.5px]" },
      {
        context: "site",
        size: "sm",
        className: "h-[30px] px-[10px] text-[13px]",
      },
      {
        context: "site",
        size: "lg",
        className: "h-[46px] rounded-[10px] px-[22px] text-[15px]",
      },
    ],
    defaultVariants: {
      context: "app",
      variant: "default",
      size: "md",
      block: false,
    },
  },
);

/** `.btn` + `.primary | .danger | .ghost | .solid-danger` + `.sm | .lg` + `.block`. */
export const button = ({
  className,
  ...o
}: Opt & {
  variant?: "default" | "primary" | "danger" | "ghost" | "solidDanger";
  size?: "md" | "sm" | "lg";
  block?: boolean;
  context?: Ctx;
} = {}) =>
  cn(
    buttonCva(o),
    // light theme, inside the app: one hover colour for every button variant (old cascade)
    (o.context ?? "app") === "app" &&
      "light:hover:border-[#b2c9c5] light:hover:bg-[#e0e5e9]",
    className,
  );

/** `.iconbtn` (and `.iconbtn.danger`): 30px square, quiet icon button. Same in and outside the app. */
export const iconButton = ({
  danger,
  className,
}: Opt & { danger?: boolean } = {}) =>
  cn(
    "inline-grid size-[30px] cursor-pointer place-items-center rounded-[7px] border-0 bg-transparent text-muted hover:bg-hover hover:text-ink light:text-[#5b747c]",
    danger && "hover:bg-danger-soft hover:text-danger",
    "light:hover:text-slate",
    className,
  );

/* ---------------------------------------------------------------- form controls */

const SELECT_ARROW =
  "bg-[url(data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20width=%2712%27%20height=%2712%27%20viewBox=%270%200%2024%2024%27%20fill=%27none%27%20stroke=%27%236b7280%27%20stroke-width=%272.5%27%3E%3Cpath%20d=%27M6%209l6%206%206-6%27/%3E%3C/svg%3E)] bg-no-repeat [background-position:right_11px_center]";

/**
 * `.input`, `select.input`, `textarea.input`, `input[type=date].input`, `input[type=file].input`.
 * Inside the app selects have no arrow (the old `.shell select.input {background}` removed it),
 * and textareas use the app font, not mono.
 */
export const input = ({
  kind = "text",
  context = "app",
  className,
}: Opt & {
  kind?: "text" | "select" | "textarea" | "date" | "file";
  context?: Ctx;
} = {}) => {
  const app = context === "app";
  return cn(
    "h-10 w-full rounded-[8px] border border-line2 bg-bg2 px-3 py-0 [outline:none] [transition:border-color_0.12s,box-shadow_0.12s] placeholder:text-[#5b6b80] focus:border-[#10b981] focus:[box-shadow:0_0_0_3px_rgba(16,185,129,0.18)] disabled:text-muted disabled:[background:var(--bg2)] light:placeholder:text-[#6c858c] light:focus:border-[#1bd488] light:focus:[box-shadow:0_0_0_3px_rgba(27,212,136,0.28)]",
    kind === "select" && "appearance-none pr-8",
    kind === "select" && !app && SELECT_ARROW,
    kind === "textarea" &&
      "h-auto min-h-[110px] resize-y px-3 py-[10px] text-[13px] leading-[1.6]",
    // the app's textareas use the app font (old `.shell textarea {font-family: inherit}`)
    kind === "textarea" && !app && "font-mono",
    kind === "date" && "[color-scheme:dark]",
    app && "h-[34px] rounded-[7px] text-[13.5px] [background:var(--bg2)]",
    kind === "file" && "h-auto px-[10px] py-2",
    className,
  );
};

/** `.field`: label + control stack. Its direct `<label>` child gets the label style. */
export const field =
  "mb-4 grid gap-[6px] [&>label]:flex [&>label]:justify-between [&>label]:text-[13px] [&>label]:font-medium [&>label]:text-ink";
/** `.field .hint`: the quiet note inside a field label (only styled inside a field before, so use it there). */
export const hint = "text-[12.5px] font-normal text-muted";

/** `.check`: a `<label>` with a checkbox and text. */
export const check =
  "flex cursor-pointer items-center gap-[9px] text-[14px] [&_input]:size-4 [&_input]:accent-[#10b981] light:[&_input]:accent-[#1bd488]";
/** `.checks`: a stack of `check` labels (aligned to the first line, box nudged down 3px). */
export const checks = "grid gap-[9px] [&_input]:mt-[3px] [&>*]:items-start";

/** `.switch`: `<label className={toggle}><input type="checkbox" /><i /></label>`. */
export const toggle =
  "relative inline-block h-5 w-[34px] cursor-pointer [&_input]:absolute [&_input]:inset-0 [&_input]:z-[1] [&_input]:m-0 [&_input]:cursor-pointer [&_input]:opacity-0 [&_i]:absolute [&_i]:inset-0 [&_i]:rounded-full [&_i]:bg-line2 [&_i]:[transition:0.15s] [&_i]:after:absolute [&_i]:after:top-[3px] [&_i]:after:left-[3px] [&_i]:after:size-[14px] [&_i]:after:rounded-full [&_i]:after:bg-white [&_i]:after:[transition:0.15s] [&_i]:after:content-[''] [&_input:checked+i]:bg-[#10b981] [&_input:checked+i]:after:[transform:translateX(14px)] [&_input:focus-visible+i]:[outline:2px_solid_var(--accent)] [&_input:focus-visible+i]:[outline-offset:2px] light:[&_input:checked+i]:bg-[#1bd488]";

/* ---------------------------------------------------------------- tabs */

/** `.tabs` / `.tabs.sub` (pill tabs). Give each tab `role="tab"` (the screenshot tool and a11y use it). */
export const tabs = ({
  sub,
  context = "app",
  className,
}: Opt & { sub?: boolean; context?: Ctx } = {}) =>
  cn(
    "flex overflow-x-auto overscroll-contain border-b border-line",
    context === "app" ? "gap-[18px]" : "gap-5",
    sub && "border-0 pt-4",
    sub && context === "site" && "gap-1",
    className,
  );

/** `.tab` / `.tab.active`, and the pill style inside `tabs({ sub: true })`. */
export const tab = ({
  active,
  sub,
  context = "app",
  className,
}: Opt & { active?: boolean; sub?: boolean; context?: Ctx } = {}) =>
  cn(
    "-mb-px cursor-pointer border-0 border-b-2 border-transparent bg-transparent px-0 font-medium whitespace-nowrap text-muted hover:text-ink",
    context === "app" ? "py-[9px] text-[13px]" : "py-[10px] text-[13.5px]",
    active && "border-ink text-ink",
    sub && "m-0 rounded-full border-0 px-3 py-[5px] text-[13.5px]",
    sub && active && "bg-ink text-bg hover:text-bg",
    className,
  );

/** `.tab-count`: amber count bubble after a tab label. */
export const tabCount =
  "ml-[6px] inline-grid h-[18px] min-w-[18px] place-items-center rounded-full bg-warn-soft px-[5px] text-[11px] font-semibold text-warn";

/* ---------------------------------------------------------------- tables */

/** `.scroll-x`: the box around a table (inside the app: a bordered panel; the last row loses its border). */
export const scrollX = ({
  context = "app",
  className,
}: Opt & { context?: Ctx } = {}) =>
  cn(
    context === "app"
      ? "overflow-x-auto overscroll-x-contain overscroll-y-auto rounded-[12px] border border-line bg-surface [&_tbody>tr:last-child>td]:border-b-0"
      : "overflow-x-auto overscroll-contain",
    className,
  );

/** `.table` (the `<table>` element). */
export const table = ({
  context = "app",
  className,
}: Opt & { context?: Ctx } = {}) =>
  cn(
    "w-full",
    context === "app"
      ? "border-separate border-spacing-0 text-[13px]"
      : "border-collapse",
    className,
  );

/** `.table th`. */
export const tableHead = ({
  context = "app",
  className,
}: Opt & { context?: Ctx } = {}) =>
  cn(
    "border-b border-line py-0 text-left text-[12px] font-medium whitespace-nowrap text-muted",
    context === "app"
      ? "h-10 bg-transparent px-4 tracking-[0] normal-case"
      : "h-9 px-3 first:pl-0 last:pr-0",
    className,
  );

/** `.table tbody tr` (and `tr.clickable`). Body rows only: cells highlight while their row is hovered. */
export const tableRow = ({
  clickable,
  className,
}: Opt & { clickable?: boolean } = {}) =>
  cn("group/row", clickable && "cursor-pointer", className);

/** `.table td`. Inside the app the last cell of a row is right-aligned. */
export const tableCell = ({
  context = "app",
  hover = true,
  className,
}: Opt & { context?: Ctx; hover?: boolean } = {}) =>
  cn(
    "border-b border-line py-[10px] align-middle",
    context === "app"
      ? "h-14 px-4 last:text-right"
      : "px-3 first:pl-0 last:pr-0",
    hover &&
      (context === "app"
        ? "group-hover/row:bg-[rgba(255,255,255,0.028)]"
        : "group-hover/row:bg-hover"),
    className,
  );

/* ---------------------------------------------------------------- labels, badges, chips */

/** `.panel`: bordered surface card. */
export const panel =
  "overflow-hidden rounded-[14px] border border-line bg-surface";

const badgeCva = cva(
  "inline-block rounded-[6px] bg-bg2 px-2 py-px font-mono text-[12px] text-ink2",
  {
    variants: {
      tone: {
        default: "",
        ok: "bg-accent-soft text-accent",
        danger: "bg-danger-soft text-danger",
        info: "bg-info-soft text-info",
        warn: "bg-warn-soft text-warn",
      },
    },
    defaultVariants: { tone: "default" },
  },
);
const BADGE_TONES: Record<string, "ok" | "danger" | "info" | "warn"> = {
  create: "ok",
  delete: "danger",
  revoke: "danger",
  remove: "danger",
  expired: "danger",
  denied: "danger",
  read: "info",
  fetch: "info",
  export: "info",
  login: "info",
  lease: "info",
  sync: "info",
  backup: "info",
  restore: "info",
  invite: "info",
  test: "info",
  update: "warn",
  rotate: "warn",
  rollback: "warn",
  role_change: "warn",
  join: "warn",
  env_roles: "warn",
  invite_revoke: "warn",
};
/** The tone the old `.badge.<action>` class gave an audit action (`badge.create`, `badge.delete`…). */
export const badgeTone = (action = "") => BADGE_TONES[action] ?? "default";
/** `.badge` (+ `.badge.<action>`: pass `tone: badgeTone(action)`). */
export const badge = ({
  tone,
  className,
}: Opt & { tone?: "default" | "ok" | "danger" | "info" | "warn" } = {}) =>
  cn(badgeCva({ tone }), className);

/** `.tag` / `.tag.admin` / `.tag.developer` (role labels). */
export const tag = ({
  role,
  context = "app",
  className,
}: Opt & { role?: string; context?: Ctx } = {}) =>
  cn(
    "inline-block border border-line bg-bg2 px-2 py-px text-[12px] font-medium text-ink2 capitalize",
    context === "app" ? "rounded-[5px]" : "rounded-full",
    role === "admin" && "border-transparent bg-accent-soft text-accent",
    role === "developer" && "border-transparent bg-info-soft text-info",
    className,
  );

/**
 * `.chip` (+ `.on`, `.static`, `.lvl-none|viewer|developer`). `clickable` = it is a `<button>`
 * (old `button.chip:hover`, which also won over the tone colours).
 */
export const chip = ({
  tone,
  isStatic,
  clickable,
  context = "app",
  className,
}: Opt & {
  tone?: "on" | "none" | "viewer" | "developer";
  isStatic?: boolean;
  clickable?: boolean;
  context?: Ctx;
} = {}) =>
  cn(
    "mr-1 mb-[2px] inline-flex h-[22px] cursor-pointer items-center border border-line bg-bg2 px-2 py-0 [font-family:inherit] text-[12px] text-ink2",
    context === "app" ? "rounded-[5px]" : "rounded-[6px]",
    (tone === "on" || tone === "developer") &&
      "border-transparent bg-accent-soft text-accent",
    tone === "none" && "border-transparent bg-danger-soft text-danger",
    tone === "viewer" && "border-transparent bg-info-soft text-info",
    isStatic && "cursor-default font-mono text-[11.5px]",
    clickable && "hover:border-line2 hover:text-ink",
    className,
  );

/** `.seg`: segmented control container. */
export const seg = ({
  context = "app",
  className,
}: Opt & { context?: Ctx } = {}) =>
  cn(
    "inline-flex gap-[2px] border border-line bg-bg2 p-[3px]",
    context === "app" ? "rounded-[8px]" : "rounded-[9px]",
    className,
  );
/** `.seg button` / `.seg button.on` (`size: "sm"` = `.seg.sm button`). */
export const segButton = ({
  on,
  size,
  context = "app",
  className,
}: Opt & { on?: boolean; size?: "sm"; context?: Ctx } = {}) =>
  cn(
    "cursor-pointer border-0 bg-transparent px-3 py-0 font-medium text-muted hover:text-ink",
    context === "app"
      ? "h-[26px] rounded-[5px] text-[12.5px]"
      : "h-7 rounded-[6px] text-[13px]",
    size === "sm" && "h-6 px-[9px] text-[12px]",
    on && "bg-surface text-ink [box-shadow:0_0_0_1px_var(--line2)]",
    className,
  );
/** `.seg button .lock`: the small amber lock icon wrapper inside a seg button. */
export const segLock = "mr-[5px] inline-flex align-[-1px] text-warn";

/* ---------------------------------------------------------------- misc */

/** `.spinner`. */
export const spinner =
  "size-[22px] animate-spinner rounded-full border-2 border-line2 border-t-ink";
/** `.splash`: full-height centring wrapper (around a spinner). */
export const splash = "grid h-full place-items-center";
/** `.muted` / `.dim`. */
export const muted = "text-muted";
export const dim = "text-muted";
/** `.mono`. */
export const mono = "font-mono";
/** `.err`. */
export const err = "text-danger";
/** `.h3`. */
export const h3 = "text-[14px] font-semibold";
/** `.link`: small quiet text link. */
export const link = "text-[12.5px] text-muted hover:text-ink";
/** `.tokenbox`: a shown-once secret / token. */
export const tokenbox =
  "my-[14px] rounded-[8px] border border-line bg-bg2 px-[14px] py-3 font-mono text-[12.5px] break-all select-all";
/** `.empty` (+ its `h3`). The old `.empty .btn {margin-top:16px}`: add `mt-4` to the button yourself. */
export const empty =
  "border-y border-line py-14 text-center text-muted [&_h3]:mb-1 [&_h3]:text-[16px] [&_h3]:font-semibold [&_h3]:text-ink";
/** `.pill` (+ its `b`). */
export const pill =
  "mb-7 inline-flex items-center gap-[9px] rounded-full border border-line2 bg-surface py-[5px] pr-[14px] pl-[6px] text-[13px] text-ink2 [&_b]:rounded-full [&_b]:bg-accent-soft [&_b]:px-[9px] [&_b]:py-px [&_b]:text-[12px] [&_b]:font-semibold [&_b]:text-accent";
/** Global `kbd` element style from the old stylesheet (index.css has none): put it on every `<kbd>`. */
export const kbd =
  "ml-[3px] rounded-[5px] border border-b-2 border-line2 bg-bg2 px-[6px] py-px text-muted [font:500_11px_var(--mono)]";
/** `.bar`: toolbar row above a table. */
export const bar = "flex flex-wrap items-center gap-2 pt-[14px] pb-[10px]";
/** `.modal-actions`: right-aligned buttons at the bottom of a Modal. */
export const modalActions = "mt-2 flex justify-end gap-2";
/** `.head` inside the app (page title row: `h1` + `p` subtitle + actions). */
export const pageHead =
  "flex flex-wrap items-center justify-between gap-4 pt-6 pb-5 [&_h1]:text-[24px] [&_h1]:leading-[1.05] [&_h1]:font-semibold [&_h1]:tracking-[-0.025em] [&_p]:mt-[2px] [&_p]:text-[13px] [&_p]:text-muted";
