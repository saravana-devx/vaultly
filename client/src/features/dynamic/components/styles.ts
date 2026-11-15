import { cn } from "@/components/ui";

// Not in primitives.ts: .alert, .c-main and .c-sub.
export const alert = (warn?: boolean) =>
  cn(
    "mb-4 rounded-[8px] px-3 py-[10px] text-[13.5px]",
    warn ? "bg-warn-soft text-warn" : "bg-danger-soft text-danger",
  );

export const cellSub = "mt-[2px] text-[12.5px] leading-[1.4] text-muted";

export const left = (iso: string) => {
  const s = Math.floor((new Date(iso).getTime() - Date.now()) / 1000);
  if (s <= 0) return "expired";
  return s >= 3600
    ? `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m left`
    : s >= 60
      ? `${Math.floor(s / 60)}m left`
      : `${s}s left`;
};
