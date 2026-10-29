import { cn } from "@/components/ui";

export const AUTO_HIDE_MS = 60000;

// `.alert` / `.alert.warn` (not in primitives yet)
export const alert =
  "mb-4 rounded-lg bg-danger-soft px-3 py-2.5 text-[13.5px] text-danger";
export const alertWarn = cn(alert, "bg-warn-soft text-warn");

// Every crumb button is the last <button> among its siblings, so the old :last-of-type rule made them all ink.
export const crumbBtn =
  "cursor-pointer rounded-[5px] border-0 bg-transparent px-[5px] py-[3px] text-ink hover:bg-hover hover:text-ink";
export const fname =
  "flex items-center gap-2.5 font-mono text-[13px] font-medium [&_svg]:text-[#7cb1ff] light:[&_svg]:text-[#45828b]";
export const cMain = "leading-[1.35] font-medium text-ink";
export const cSub = "mt-[2px] text-[12.5px] leading-[1.4] text-muted";
export const keyCell =
  "font-mono text-[13px] leading-[1.35] font-medium text-ink";
export const taglink =
  "mr-2.5 cursor-pointer border-0 bg-transparent p-0 [font:12px_var(--app-sans)] text-muted hover:text-accent";
