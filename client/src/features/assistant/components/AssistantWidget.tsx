import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";
import { useOnClickOutside } from "usehooks-ts";
import { Icon, button, cn, iconButton, input } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { validate } from "@/lib/forms";
import { askDocs } from "../api";
import { useGreeting, useIntro } from "../hooks";
import {
  MAX_QUESTION,
  questionSchema,
  type Answer as AnswerData,
} from "../schemas";
import { Answer } from "./Answer";

const EXAMPLES = [
  "How do I rotate a service token?",
  "How do I install the CLI?",
  "What is a protected environment?",
];

const bubble = "max-w-[88%] rounded-[12px] px-3 py-2 wrap-anywhere";
const botBubble = cn(
  bubble,
  "justify-self-start rounded-bl-[4px] bg-hover text-ink2 [&_b]:text-ink",
);
const floating =
  "border border-line2 bg-surface [box-shadow:0_18px_50px_-12px_rgba(0,0,0,0.45)] light:[box-shadow:0_18px_50px_-16px_rgba(20,35,42,0.35)]";

interface Entry {
  id: number;
  question: string;
  result: AnswerData;
}

const errorText = (e: Error) =>
  e instanceof ApiError && e.status === 500
    ? "I could not answer right now. Try again in a moment."
    : e.message;

/** The round help button in the corner and the chat panel it opens. The chat is kept until a reload. */
export function AssistantWidget({
  open,
  onOpenChange,
  userId,
  name,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  name?: string;
}) {
  // Not on the landing page. It stays mounted there, so the chat is kept on the way to another page.
  const hidden = useLocation().pathname === "/";
  const greeting = useGreeting(open, hidden);
  // Opened by itself: don't take the keyboard focus from the page (on phones it would pop up the keyboard).
  const byItself = useRef(false);
  useIntro(userId, open, () => {
    byItself.current = true;
    onOpenChange(true);
  });
  const [question, setQuestion] = useState("");
  const [invalid, setInvalid] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const root = useRef<HTMLDivElement>(null!);
  const box = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const ask = useMutation({
    mutationFn: askDocs,
    onSuccess: (result, asked) => {
      setEntries((list) => [
        ...list,
        { id: list.length, question: asked, result },
      ]);
    },
    // give the question back, so it can be sent again
    onError: (_, asked) => setQuestion((typed) => typed || asked),
  });

  useEffect(() => {
    if (open && !byItself.current) box.current?.focus();
    byItself.current = false;
  }, [open]);

  // keep the newest message in view
  useEffect(() => {
    log.current?.scrollTo(0, log.current.scrollHeight);
  }, [open, entries, ask.isPending, ask.isError]);

  // root holds the launcher too, so clicking it toggles the chat instead of closing and reopening it
  useOnClickOutside(root, () => open && onOpenChange(false));

  const close = () => {
    onOpenChange(false);
    launcher.current?.focus();
  };
  const submit = (text: string) => {
    if (ask.isPending) return;
    const form = validate(questionSchema, { question: text });
    setInvalid(form.ok ? "" : form.error);
    if (!form.ok) return;
    setQuestion("");
    ask.mutate(form.data.question);
    box.current?.focus();
  };
  const error = invalid || (ask.error ? errorText(ask.error) : "");
  const firstName = name?.trim().split(/\s+/)[0];

  if (hidden) return null;
  return (
    // z-40: above the page, below dialogs and the phone menu
    <div
      ref={root}
      // the app's colours and type, also on the docs pages
      data-scope="app"
      className="fixed right-5 bottom-5 z-40 grid justify-items-end gap-3 font-app [font-feature-settings:normal] text-[14px] tracking-[-0.003em] text-ink max-[640px]:right-4 max-[640px]:bottom-4 [&_button]:[font-family:inherit] [&_textarea]:[font-family:inherit]"
    >
      {open && (
        <section
          id="assistant-panel"
          role="dialog"
          aria-label="Vaultly assistant"
          onKeyDown={(e) => e.key === "Escape" && close()}
          className={cn(
            floating,
            "flex h-[min(560px,calc(100dvh-110px))] w-[min(384px,calc(100vw-32px))] animate-rise flex-col overflow-hidden rounded-[16px]",
          )}
        >
          <header className="flex items-center gap-3 border-b border-line py-3 pr-3 pl-4">
            <span className="grid size-8 flex-none place-items-center rounded-full bg-accent-soft text-accent">
              <Icon name="sparkles" size={16} />
            </span>
            <div className="min-w-0 flex-1 leading-[1.3]">
              <h2 className="text-[14px] font-semibold">Vaultly assistant</h2>
              <p className="text-[12px] text-muted">Answers from the docs</p>
            </div>
            <button
              className={iconButton()}
              onClick={close}
              aria-label="Close assistant"
            >
              <Icon name="x" size={16} />
            </button>
          </header>

          <div
            ref={log}
            aria-live="polite"
            className="grid flex-1 auto-rows-max content-start gap-3 overflow-y-auto overscroll-contain p-4 text-[13.5px] leading-[1.55]"
          >
            <div className={botBubble}>
              Hi{firstName ? ` ${firstName}` : ""}, how can I help you?
            </div>
            {!entries.length && !ask.isPending && !ask.isError && (
              <div className="grid justify-items-start gap-2">
                {EXAMPLES.map((q) => (
                  <button
                    key={q}
                    className={button({ size: "sm" })}
                    onClick={() => submit(q)}
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
            {entries.map((entry) => (
              <div key={entry.id} className="grid gap-3">
                <Question text={entry.question} />
                <div className={botBubble}>
                  <Answer {...entry.result} />
                </div>
              </div>
            ))}
            {ask.isPending && (
              <>
                <Question text={ask.variables} />
                <div className={cn(botBubble, "animate-pulse")}>
                  Searching the docs…
                </div>
              </>
            )}
            {error && !ask.isPending && (
              <div
                role="alert"
                className="rounded-[8px] bg-danger-soft px-3 py-2 text-danger"
              >
                {error}
              </div>
            )}
          </div>

          <form
            className="border-t border-line p-3"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              submit(question);
            }}
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={box}
                rows={1}
                className={input({
                  kind: "textarea",
                  className:
                    "field-sizing-content max-h-[110px] min-h-[36px] flex-1 resize-none px-3 py-[7px] text-[13.5px] leading-[1.5] max-[640px]:text-[16px]",
                })}
                placeholder="Ask about Vaultly…"
                aria-label="Your question"
                maxLength={MAX_QUESTION}
                value={question}
                onChange={(e) => {
                  setQuestion(e.target.value);
                  setInvalid("");
                }}
                onKeyDown={(e) => {
                  // Enter sends, Shift+Enter adds a line. isComposing: Enter that picks an IME suggestion.
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    submit(question);
                  }
                }}
              />
              <button
                className={button({
                  variant: "primary",
                  className: "size-9 flex-none rounded-full p-0",
                })}
                disabled={ask.isPending || !question.trim()}
                aria-label="Send"
              >
                <Icon name="send" size={16} stroke={2.2} />
              </button>
            </div>
            <p className="mt-2 text-[11.5px] leading-[1.4] text-muted">
              Don’t paste secrets. Questions are sent to Google and Groq.
            </p>
          </form>
        </section>
      )}

      {greeting.visible && !open && (
        <div
          className={cn(
            floating,
            "flex animate-rise items-center gap-1 rounded-[14px] rounded-br-[4px] py-1 pr-1 pl-4 text-[13.5px]",
          )}
          role="status"
        >
          <button
            className="cursor-pointer border-0 bg-transparent p-0 text-ink"
            onClick={() => onOpenChange(true)}
          >
            Hi{firstName ? ` ${firstName}` : ""}, how can I help you?
          </button>
          <button
            className={iconButton()}
            onClick={greeting.dismiss}
            aria-label="Dismiss"
          >
            <Icon name="x" size={14} />
          </button>
        </div>
      )}

      <button
        ref={launcher}
        className="grid size-12 cursor-pointer place-items-center rounded-full border-0 bg-btn text-btn-ink [box-shadow:0_8px_24px_-6px_rgba(0,0,0,0.45)] [transition:background_0.12s] hover:bg-btn-hover"
        onClick={() => (open ? close() : onOpenChange(true))}
        aria-label={open ? "Close assistant" : "Open assistant"}
        aria-expanded={open}
        aria-controls="assistant-panel"
        title={open ? undefined : "Ask the docs"}
      >
        <Icon name={open ? "down" : "sparkles"} size={22} />
      </button>
    </div>
  );
}

const Question = ({ text }: { text: string }) => (
  <div
    className={cn(
      bubble,
      "justify-self-end rounded-br-[4px] bg-accent-soft whitespace-pre-wrap text-ink",
    )}
  >
    {text}
  </div>
);
