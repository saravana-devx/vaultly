import type { ReactNode } from "react";
import { Icon, copy } from "@/components/ui";
import { cn, iconButton } from "@/components/ui";

// A command or snippet: plain text beside an accent rule, with a copy button.
export function Cmd({ children }: { children: ReactNode }) {
  const text = String(children).trim();
  return (
    <div className="group relative mt-4 border-l-2 border-accent py-[4px] pr-[44px] pl-[22px]">
      <pre className="m-0 overflow-x-visible wrap-anywhere whitespace-pre-wrap text-ink [font:13.5px/1.85_var(--mono)]">
        {text}
      </pre>
      <button
        className={iconButton({
          className:
            "absolute top-[2px] right-0 opacity-0 [transition:opacity_.12s] group-hover:opacity-100 focus-visible:opacity-100",
        })}
        onClick={() => copy(text, "Copied")}
        aria-label="Copy"
        title="Copy"
      >
        <Icon name="copy" size={15} />
      </button>
    </div>
  );
}

// A short callout: tip, note or warning.
export function Note({
  kind = "note",
  children,
}: {
  kind?: "note" | "tip" | "warn";
  children: ReactNode;
}) {
  const label = kind === "warn" ? "Important" : kind === "tip" ? "Tip" : "Note";
  return (
    <div
      className={cn(
        "mt-4 grid grid-cols-[auto_1fr] gap-[14px] rounded-[10px] border border-line2 bg-bg2 px-4 py-[14px] text-[14.5px] leading-[1.6] text-ink2",
        kind === "tip" &&
          "border-[rgba(52,211,153,0.35)] bg-[rgba(52,211,153,0.07)]",
        kind === "warn" &&
          "border-[rgba(251,191,36,0.4)] bg-[rgba(251,191,36,0.08)]",
      )}
    >
      {/* ! beats the article's [&_b] colour */}
      <b
        className={cn(
          "pt-[3px] text-[12px] tracking-[0.05em] uppercase",
          kind === "tip"
            ? "text-[#34d399]! light:text-[#1a8a5c]!"
            : kind === "warn"
              ? "text-[#fbbf24]! light:text-[#a16207]!"
              : "text-ink",
        )}
      >
        {label}
      </b>
      <div>{children}</div>
    </div>
  );
}

export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="m-0 w-full min-w-[420px] border-collapse text-[14.5px] [&_td]:border-b [&_td]:border-line [&_td]:py-[14px] [&_td]:pr-4 [&_td]:pl-0 [&_td]:align-top [&_td]:text-ink2 [&_td_code]:border-0 [&_td_code]:bg-transparent [&_td_code]:p-0 [&_td_code]:text-[0.86em] [&_td_code]:whitespace-normal [&_th]:border-b [&_th]:border-line2 [&_th]:pt-0 [&_th]:pr-3 [&_th]:pb-[10px] [&_th]:pl-0 [&_th]:text-left [&_th]:text-[12px] [&_th]:font-medium [&_th]:tracking-[0.05em] [&_th]:text-muted [&_th]:uppercase">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export interface DocPage {
  slug: string;
  title: string;
  group: string;
  summary: string;
  keywords?: string;
  body: () => ReactNode;
}
