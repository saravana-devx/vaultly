import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// tailwind-merge needs to know the custom theme names so it doesn't treat e.g. text-ink2 (a colour)
// and text-[13px] (a size) as the same group.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      color: [
        "bg",
        "bg2",
        "surface",
        "ink",
        "ink2",
        "muted",
        "line",
        "line2",
        "hover",
        "accent",
        "accent-soft",
        "danger",
        "danger-soft",
        "warn",
        "warn-soft",
        "info",
        "info-soft",
        "btn",
        "btn-hover",
        "btn-ink",
        "slate",
        "deep",
        "deeper",
        "chart",
      ],
      font: ["app"],
      shadow: ["panel"],
    },
  },
});

/** Join class names; later Tailwind classes win over earlier conflicting ones. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
