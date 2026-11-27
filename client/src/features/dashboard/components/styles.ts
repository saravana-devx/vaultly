import { cn } from "@/lib/cn";

// Square icon tile next to card titles and stats.
const TILE = {
  accent: "bg-accent-soft text-accent",
  dark: "bg-ink text-bg",
  warn: "bg-warn-soft text-warn",
};

export const tile = (tone: keyof typeof TILE = "accent") =>
  cn(
    "inline-grid size-8 flex-none place-items-center rounded-[9px]",
    TILE[tone],
  );

// Small status pill ("Encrypted at rest", "All healthy", "Access" …).
const PILL: Record<string, string> = {
  ok: "border-transparent bg-accent-soft text-accent",
  warn: "border-transparent bg-warn-soft text-warn",
  bad: "border-transparent bg-danger-soft text-danger",
  info: "border-transparent bg-info-soft text-info",
  plain: "",
};

export const pillClass = (tone: string, className?: string) =>
  cn(
    "inline-flex h-[22px] items-center gap-[5px] rounded-[99px] border border-line bg-bg2 px-[9px] text-[12px] font-medium whitespace-nowrap text-ink2",
    PILL[tone],
    className,
  );

export const card =
  "mb-4 overflow-hidden rounded-[14px] border border-line bg-surface";

export const cardHead =
  "flex items-center justify-between gap-3 px-[22px] py-[18px]";

export const cardTitle =
  "flex items-center gap-[11px] text-[15px] font-semibold tracking-[-0.01em]";

export const cardLink = "text-[12.5px] text-muted hover:text-ink";
