import type { ReactNode } from "react";
import type { Answer as AnswerData } from "../schemas";

// The model answers in plain text with a little Markdown: show **bold** and `code`, leave the rest as is.
const formatted = (text: string): ReactNode[] =>
  text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/).map((part, i) => {
    if (part.startsWith("**") && part.length > 4)
      return <b key={i}>{part.slice(2, -2)}</b>;
    if (part.startsWith("`") && part.length > 2)
      return (
        <code
          key={i}
          className="rounded-[5px] border border-line bg-surface px-[5px] py-px font-mono text-[0.9em]"
        >
          {part.slice(1, -1)}
        </code>
      );
    return part;
  });

export function Answer({ answer, sources }: AnswerData) {
  const files = [...new Set(sources.map((s) => s.source))];
  return (
    <>
      <div className="whitespace-pre-wrap">{formatted(answer)}</div>
      {files.length > 0 ? (
        <details className="mt-2 text-[12px] text-muted">
          <summary className="cursor-pointer">Sources</summary>
          <ul className="mt-1 grid gap-[2px] pl-[14px] font-mono">
            {files.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </details>
      ) : (
        // no sources: the docs had no answer
        <a
          href="/docs"
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-block text-[12.5px] text-accent hover:underline"
        >
          Browse the documentation
        </a>
      )}
    </>
  );
}
