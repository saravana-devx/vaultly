import { cn } from "@/components/ui";

// Not in primitives.ts yet: .block (a page section), .sect (section title row), .alert and .c-main.
export const section = "mb-9";

export const sect =
  "mb-3 flex items-center justify-between [&_h2]:text-[13.5px] [&_h2]:font-semibold [&_h2]:tracking-[-0.015em] [&_small]:text-[12.5px] [&_small]:text-muted";

export const alert = (warn?: boolean) =>
  cn(
    "mb-4 rounded-[8px] px-3 py-[10px] text-[13.5px]",
    warn ? "bg-warn-soft text-warn" : "bg-danger-soft text-danger",
  );
