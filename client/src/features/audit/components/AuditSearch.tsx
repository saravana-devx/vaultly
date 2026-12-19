import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from "@/features/auth";
import { Icon, badge, button, input } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { describeEvent } from "@/lib/events";
import { validate } from "@/lib/forms";
import { searchAudit } from "../api";
import { auditQuerySchema, type AuditSearchResult } from "../schemas";

const EXAMPLES = [
  "Who revealed secrets in the last 7 days?",
  "What did I do today?",
  "Show the last 10 sign-ins",
];

const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

const errorText = (e: Error) =>
  e instanceof ApiError && e.status === 500
    ? "The search did not work right now. Try again in a moment."
    : e.message;

// How the sentence was understood, so a wrong reading is easy to spot.
function chips(f: AuditSearchResult["filters_used"], userId?: string) {
  return [
    f.action && describeEvent(f.action).label,
    f.environment && `Environment: ${f.environment}`,
    f.actor && `By: ${f.actor === userId ? "you" : f.actor}`,
    f.from && `From ${when(f.from)}`,
    f.to && `Until ${when(f.to)}`,
    `Newest ${f.limit}`,
  ].filter((c): c is string => Boolean(c));
}

/** Plain-English search of the workspace's log. The page shows the results in its own table. */
export function AuditSearch({
  orgId,
  result,
  onResult,
}: {
  orgId: string;
  result: AuditSearchResult | null;
  onResult: (result: AuditSearchResult | null) => void;
}) {
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [invalid, setInvalid] = useState("");
  const search = useMutation({
    mutationFn: (q: string) => searchAudit(orgId, q),
    onSuccess: onResult,
    // don't leave old results under a question they don't answer
    onError: () => onResult(null),
  });

  const submit = (text: string) => {
    if (search.isPending) return;
    const form = validate(auditQuerySchema, { query: text });
    setInvalid(form.ok ? "" : form.error);
    if (form.ok) search.mutate(form.data.query);
  };
  const clear = () => {
    setQuery("");
    setInvalid("");
    search.reset();
    onResult(null);
  };
  const error = invalid || (search.error ? errorText(search.error) : "");

  return (
    <section className="pb-5" aria-label="Ask the audit log">
      <form
        className="flex gap-2"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          submit(query);
        }}
      >
        <div className="relative min-w-0 flex-1 [&>svg]:pointer-events-none [&>svg]:absolute [&>svg]:top-[9px] [&>svg]:left-2.5 [&>svg]:text-accent">
          <Icon name="sparkles" size={16} />
          <input
            className={input({ className: "pl-8" })}
            placeholder="Ask in plain English: who revealed prod secrets last week?"
            aria-label="Ask the audit log"
            maxLength={500}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setInvalid("");
            }}
          />
        </div>
        <button
          className={button({ variant: "primary", className: "h-[34px]" })}
          disabled={search.isPending || !query.trim()}
        >
          {search.isPending ? "Searching…" : "Search"}
        </button>
        {(result || error) && (
          <button
            type="button"
            className={button({ className: "h-[34px]" })}
            onClick={clear}
          >
            Clear
          </button>
        )}
      </form>

      {error && !search.isPending && (
        <div
          role="alert"
          className="mt-2 rounded-[8px] bg-danger-soft px-3 py-2 text-[13px] text-danger"
        >
          {error}
        </div>
      )}
      {result ? (
        <div
          className="mt-2 flex flex-wrap items-center gap-[6px] text-[12.5px] text-muted"
          aria-label="Filters used"
        >
          Understood as
          {chips(result.filters_used, user?.id).map((c) => (
            <span key={c} className={badge({ className: "font-app" })}>
              {c}
            </span>
          ))}
        </div>
      ) : (
        !error && (
          <div className="mt-2 flex flex-wrap items-center gap-[6px] text-[12.5px] text-muted">
            Try
            {EXAMPLES.map((q) => (
              <button
                key={q}
                type="button"
                className="cursor-pointer rounded-full border border-line bg-transparent px-[10px] py-[3px] text-[12.5px] text-ink2 [transition:border-color_0.12s,color_0.12s] hover:border-line2 hover:text-ink disabled:cursor-not-allowed disabled:opacity-[0.55]"
                disabled={search.isPending}
                onClick={() => {
                  setQuery(q);
                  submit(q);
                }}
              >
                {q}
              </button>
            ))}
            <span className="ml-auto max-[960px]:ml-0">
              Questions are sent to Groq; your log is not.
            </span>
          </div>
        )
      )}
    </section>
  );
}
