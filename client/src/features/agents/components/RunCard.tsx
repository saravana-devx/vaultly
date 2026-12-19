import { useState, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Icon, button, cn, panel, spinner, toast } from "@/components/ui";
import { setUpTemporaryLogins, approveRun, denyRun, reuseToken } from "../api";
import type { Run } from "../schemas";
import { ReportTable } from "./ReportTable";

function Step({
  icon,
  tone = "plain",
  title,
  children,
}: {
  icon: string;
  tone?: "plain" | "ok" | "warn" | "bad";
  title: string;
  children?: ReactNode;
}) {
  return (
    <li className="grid grid-cols-[28px_minmax(0,1fr)] gap-3">
      <span
        className={cn(
          "grid size-7 place-items-center rounded-full bg-hover text-ink2",
          tone === "ok" && "bg-accent-soft text-accent",
          tone === "warn" && "bg-warn-soft text-warn",
          tone === "bad" && "bg-danger-soft text-danger",
        )}
      >
        <Icon name={icon} size={14} />
      </span>
      <div className="min-w-0 pt-[3px]">
        <b className="text-[13.5px] font-semibold">{title}</b>
        {children}
      </div>
    </li>
  );
}

const note = "mt-1 text-[13px] leading-[1.55] text-muted";

/** One question to the agent, from asking to the report. */
export function RunCard({
  run,
  projectId,
  projectName,
  sample,
  admin,
  onChange,
}: {
  run: Run;
  projectId: string;
  projectName: string;
  sample: boolean;
  admin: boolean;
  onChange: (run: Run) => void;
}) {
  // what the person decided; the request itself is gone from a finished run
  const [decided, setDecided] = useState<"approved" | "denied" | null>(null);
  const fail = (e: Error) => toast.error(e.message);
  const approve = useMutation({
    mutationFn: () => approveRun(run.id, run.request!),
    onSuccess: (r) => {
      setDecided("approved");
      onChange(r);
    },
    onError: fail,
  });
  const deny = useMutation({
    mutationFn: () => denyRun(run.id),
    onSuccess: (r) => {
      setDecided("denied");
      onChange(r);
    },
    onError: fail,
  });
  const setUp = useMutation({
    mutationFn: () => setUpTemporaryLogins(projectId),
    onSuccess: (dynamic_id) =>
      onChange({ ...run, request: { ...run.request!, dynamic_id } }),
    onError: fail,
  });
  const reuse = useMutation({
    mutationFn: () => reuseToken(run.id),
    onError: fail,
  });
  const busy = approve.isPending || deny.isPending;
  const request = run.request;
  const temporary = !!request?.dynamic_id;
  const loginDeleted = !!run.report?.login_deleted;
  const attempts = reuse.data && [
    { what: "The token", ...reuse.data.token },
    ...(reuse.data.login
      ? [{ what: "The password", ...reuse.data.login }]
      : []),
  ];
  const allRefused = attempts?.every((a) => a.refused);
  const setUpButton = (primary: boolean) => (
    <button
      className={button({
        variant: primary ? "primary" : "default",
        className: "mt-3",
      })}
      disabled={setUp.isPending || busy}
      onClick={() => setUp.mutate()}
    >
      <Icon name="plus" size={14} />{" "}
      {setUp.isPending ? "Setting up…" : "Set up temporary logins"}
    </button>
  );

  return (
    <article className={panel} aria-label={run.question}>
      <ol className="grid gap-5 p-5">
        <Step icon="users" title="You asked">
          <p className={cn(note, "wrap-anywhere text-ink2")}>{run.question}</p>
        </Step>

        {request && (
          <Step
            icon="key2"
            tone="warn"
            title="The agent wants to use a secret. Do you allow it?"
          >
            <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-[13px] [&_dd]:wrap-anywhere [&_dt]:text-muted">
              <dt>Secret</dt>
              <dd className="font-mono">{request.secret_name}</dd>
              <dt>Where</dt>
              <dd>
                {projectName} · {request.environment} · {request.path}
              </dd>
              <dt>Why</dt>
              <dd>{request.reason}</dd>
            </dl>
            {temporary || request.secret_id ? (
              <>
                <p className={note}>
                  {temporary
                    ? "Vaultly will make a database login just for this report and delete it right after. "
                    : "This is a stored password, which keeps working after the report. "}
                  The agent’s code uses it; the AI model never sees it.
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    className={button({ variant: "primary" })}
                    disabled={busy || setUp.isPending}
                    onClick={() => approve.mutate()}
                  >
                    {approve.isPending ? "Making the report…" : "Approve once"}
                  </button>
                  <button
                    className={button()}
                    disabled={busy || setUp.isPending}
                    onClick={() => deny.mutate()}
                  >
                    Refuse
                  </button>
                </div>
                {!temporary && sample && admin && setUpButton(false)}
              </>
            ) : (
              <>
                <p className={note}>
                  {projectName} has no database login for the agent yet.
                  {!sample
                    ? ` Add ${request.secret_name} to the ${request.path} folder in ${request.environment}, then ask again.`
                    : admin
                      ? " Vaultly can make one for each report, in a sample database of made-up orders, and delete it afterwards."
                      : " Ask an admin to open this page and set it up."}
                </p>
                {sample && admin && setUpButton(true)}
              </>
            )}
          </Step>
        )}

        {decided === "approved" && (
          <Step
            icon="check"
            tone="ok"
            title={
              loginDeleted
                ? "You approved. A login was made, used once and deleted"
                : run.report
                  ? "You approved. The secret was used once"
                  : "You approved"
            }
          >
            <p className={note}>
              {loginDeleted
                ? "It existed only while the report ran."
                : "Vaultly made a single-use token for the agent’s code."}
            </p>
          </Step>
        )}
        {decided === "denied" && (
          <Step icon="x" tone="bad" title="You refused. No token was made" />
        )}

        {run.status === "failed" && (
          <Step icon="alert" tone="bad" title="The report did not work">
            <p className={note}>{run.error}</p>
          </Step>
        )}
        {run.status === "done" && (
          <Step icon="sparkles" tone="ok" title="The agent’s answer">
            <p className="mt-1 text-[14px] leading-[1.65] wrap-anywhere whitespace-pre-line text-ink2">
              {run.answer}
            </p>
            {run.report && (
              <div className="mt-4">
                <ReportTable rows={run.report.rows} />
              </div>
            )}
          </Step>
        )}

        {run.report && (
          <Step
            icon="shield"
            tone={attempts ? (allRefused ? "ok" : "bad") : "plain"}
            title={
              !attempts
                ? loginDeleted
                  ? "What if someone stole the password?"
                  : "Is the token really dead?"
                : allRefused
                  ? "Refused, as it should be"
                  : "Something was accepted again!"
            }
          >
            {attempts ? (
              <ul className="mt-1 grid gap-1 text-[13px] leading-[1.55] text-muted">
                {attempts.map((a) => (
                  <li key={a.what}>
                    <b className="font-medium text-ink">{a.what}:</b> {a.detail}
                  </li>
                ))}
              </ul>
            ) : (
              <p className={note}>
                {loginDeleted
                  ? "Try the same token and the same password again, as a thief would."
                  : "Have the agent try the same token a second time."}
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {!attempts && (
                <button
                  className={button({ size: "sm" })}
                  disabled={reuse.isPending}
                  onClick={() => reuse.mutate()}
                >
                  {reuse.isPending ? "Trying…" : "Try it again"}
                </button>
              )}
              {admin && (
                <Link
                  to="/dashboard/audit?kind=agent"
                  className="text-[13px] text-accent hover:underline"
                >
                  See it in the audit log
                </Link>
              )}
            </div>
          </Step>
        )}
      </ol>
      {busy && (
        <div
          role="status"
          className="flex items-center gap-3 border-t border-line px-5 py-3 text-[13px] text-muted"
        >
          <div className={spinner} /> The agent is working…
        </div>
      )}
    </article>
  );
}
