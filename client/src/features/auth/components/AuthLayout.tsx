import type { ReactNode } from "react";
import { useState } from "react";
import { useForm, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Link } from "react-router-dom";
import { Logo, button, spinner } from "@/components/ui";
import { site } from "./shared";

// .alert is not in primitives.ts yet
const alert =
  "mb-4 rounded-[8px] bg-danger-soft px-3 py-[10px] text-[13.5px] text-danger";

const comment = "text-[#6b7b8f] light:text-[#8fb0ab]";

const value = "text-[#e5c07b] light:text-warn";

export function Aside({ heading }: { heading: ReactNode }) {
  return (
    <aside className="relative flex flex-col justify-center gap-14 overflow-hidden border-l border-line bg-bg2 p-[clamp(32px,5vw,72px)] text-[#e8e9ec] max-[960px]:hidden light:bg-deep light:text-[#fbfcfc]">
      <h2 className="max-w-[15ch] text-[clamp(32px,3.6vw,50px)] leading-[1.05] font-bold tracking-[-0.02em] [&_em]:text-accent [&_em]:not-italic light:[&_em]:text-[#1bd488]">
        {heading}
      </h2>
      <div>
        <div className="overflow-x-auto rounded-none border-l-2 border-l-[#1bd488] bg-transparent py-1 pr-0 pl-5 whitespace-pre text-[#cfd3da] [font:12.5px/1.85_var(--mono)] light:border-l-[rgba(251,252,252,0.16)] light:bg-deeper light:text-[#e0e5e9]">
          <span className={comment}># what your app sees</span>
          {"\n"}DATABASE_URL=<span className={value}>••••••••••••</span>
          {"\n"}STRIPE_KEY=<span className={value}>••••••••••••</span>
          {"\n"}JWT_SECRET=<span className={value}>••••••••••••</span>
        </div>
        <ul className="m-[30px_0_0] grid max-w-[40ch] list-none gap-3 p-0 text-[14.5px] text-[#9ba0aa] light:text-[#b2c9c5] [&_b]:font-medium [&_b]:text-[#e8e9ec] light:[&_b]:text-[#fbfcfc]">
          <li>
            <b>Encrypted at rest.</b> AES-256-GCM with a key per project.
          </li>
          <li>
            <b>Versioned.</b> Roll back any change.
          </li>
          <li>
            <b>Audited.</b> Every read and write is logged.
          </li>
        </ul>
      </div>
    </aside>
  );
}

type Values = Record<string, string>;

export function Layout({
  title,
  sub,
  schema,
  defaultValues,
  onSubmit,
  cta,
  alt,
  aside,
  children,
}: {
  title: string;
  sub?: string;
  schema: z.ZodType<Values, Values>;
  defaultValues: Values;
  onSubmit: (values: Values) => Promise<void>;
  cta: string;
  alt?: ReactNode;
  aside?: ReactNode;
  children: (form: UseFormReturn<Values>) => ReactNode;
}) {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues,
  });
  return (
    <div className="grid min-h-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)] max-[960px]:grid-cols-[1fr]">
      <div className="flex min-h-screen flex-col px-[clamp(24px,5vw,64px)] py-[28px]">
        <header className="flex items-center justify-between">
          <Link to="/">
            <Logo />
          </Link>
          <Link to="/" className="text-[13px] text-muted hover:text-ink">
            ← Back to home
          </Link>
        </header>
        <form
          className="m-auto w-full max-w-[380px] px-0 py-10"
          noValidate={false}
          onSubmit={form.handleSubmit(async (values) => {
            setErr("");
            setBusy(true);
            try {
              await onSubmit(values);
              setBusy(false);
            } catch (x) {
              setErr(x.message);
              setBusy(false);
            }
          })}
        >
          <h1 className="text-[40px] leading-[1.05] font-bold tracking-[-0.02em]">
            {title}
          </h1>
          <p className="m-[10px_0_30px] text-muted">{sub}</p>
          {err && (
            <div className={alert} role="alert">
              {err}
            </div>
          )}
          {children(form)}
          <button
            className={button({
              ...site,
              variant: "primary",
              size: "lg",
              block: true,
              // the old global .block rule also gave this button a 36px bottom margin
              className: "mb-9",
            })}
            disabled={busy}
          >
            {busy ? (
              <span
                className={spinner}
                style={{
                  width: 16,
                  height: 16,
                  borderColor: "rgba(128,128,128,.5)",
                  borderTopColor: "var(--btn-ink)",
                }}
              />
            ) : (
              cta
            )}
          </button>
          <p className="mt-6 text-[14px] text-muted [&_a]:font-medium [&_a]:text-ink [&_a]:underline [&_a]:decoration-line2 [&_a]:underline-offset-3 [&_a:hover]:decoration-ink">
            {alt}
          </p>
        </form>
        <footer className="text-[12.5px] text-muted">
          Secrets are encrypted with AES-256-GCM before they reach the database.
        </footer>
      </div>
      {aside}
    </div>
  );
}
