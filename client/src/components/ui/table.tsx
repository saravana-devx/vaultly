import type { ReactNode, CSSProperties } from "react";
import { ago, hue, Icon, Menu, type MenuItem } from "./ui";
import { cn, dim, tableCell } from "./primitives";

const ENV_COLORS: Record<string, string> = {
  dev: "#60a5fa",
  development: "#60a5fa",
  staging: "#fbbf24",
  stage: "#fbbf24",
  prod: "#34d399",
  production: "#34d399",
};

// Environment name with a colour dot: dev blue, staging amber, prod green, others by name.
export function EnvTag({ slug }: { slug: string }) {
  const color = ENV_COLORS[slug] || `hsl(${hue(slug)} 65% 62%)`;
  return (
    <span
      className="inline-flex items-center gap-[7px] whitespace-nowrap text-ink2 [font:500_12px_var(--mono)]"
      style={{ "--c": color } as CSSProperties}
    >
      <i className="size-[7px] rounded-full bg-[var(--c,var(--muted))] [box-shadow:0_0_0_3px_color-mix(in_srgb,var(--c,var(--muted))_16%,transparent)]" />
      {slug}
    </span>
  );
}

// tone: ok | warn | bad | info | idle
export function StateDot({
  tone = "idle",
  children,
  className,
}: {
  tone?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 whitespace-nowrap text-ink",
        className,
      )}
    >
      <i
        className={cn(
          "size-[7px] rounded-full bg-muted",
          tone === "ok" && "bg-[#34d399] light:bg-[#1bd488]",
          tone === "warn" && "bg-[#fbbf24]",
          tone === "bad" && "bg-[#fb7185]",
          tone === "info" && "bg-[#60a5fa]",
        )}
      />
      {children}
    </span>
  );
}

export function Rel({
  iso,
  empty = "Never",
}: {
  iso?: string | null;
  empty?: string;
}) {
  if (!iso) return <span className={dim}>{empty}</span>;
  return (
    <time dateTime={iso} title={new Date(iso).toLocaleString()}>
      {ago(iso)}
    </time>
  );
}

export function TableFoot({
  children,
  right,
}: {
  children?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="flex min-h-[44px] items-center justify-between border-t border-line px-4 py-2 text-[12.5px] text-muted">
      <span>{children}</span>
      {right}
    </div>
  );
}

export function EmptyRow({
  cols,
  title,
  hint,
  icon = "layers",
}: {
  cols: number;
  title: string;
  hint?: ReactNode;
  icon?: string;
}) {
  return (
    <tr>
      <td colSpan={cols} className={tableCell({ hover: false })}>
        <div className="grid justify-items-center gap-1 px-4 py-9 text-center text-muted">
          <span className="mb-[6px] grid size-[38px] place-items-center rounded-[10px] border border-line bg-bg2">
            <Icon name={icon} size={18} />
          </span>
          <b className="text-[14px] font-medium text-ink">{title}</b>
          {hint && <span>{hint}</span>}
        </div>
      </td>
    </tr>
  );
}

// Row actions stay out of the way until the row is hovered or focused.
export function RowMenu({
  items,
}: {
  items: (MenuItem | false | null | undefined)[];
}) {
  if (!items.filter(Boolean).length) return null;
  return (
    // faint until its table row is hovered or focused, or while its menu is open
    <span className="inline-flex opacity-50 [transition:opacity_0.1s] has-[[role=menu]]:opacity-100 [tr:focus-within_&]:opacity-100 [tr:hover_&]:opacity-100">
      <Menu items={items} />
    </span>
  );
}

export const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;
export const cap = (s: string = "") => s.charAt(0).toUpperCase() + s.slice(1);
