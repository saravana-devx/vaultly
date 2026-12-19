import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useAuth } from "@/features/auth";
import { useProjects } from "@/features/projects";
import { Icon, button, input, pageHead, panel, spinner } from "@/components/ui";
import { validate } from "@/lib/forms";
import { startRun } from "../api";
import { RunCard } from "../components/RunCard";
import { useAgentStatus } from "../queries";
import { MAX_QUESTION, questionSchema, type Run } from "../schemas";

const REPORTS: [string, string, string][] = [
  ["Monthly revenue", "Orders and revenue for each month", "layers"],
  ["Top customers", "The five customers who spent the most", "users"],
];

interface Entry {
  run: Run;
  projectId: string;
  projectName: string;
}

export default function Agents() {
  const { orgId, org } = useAuth();
  const status = useAgentStatus();
  const { data: projects = [], isPending } = useProjects(orgId ?? undefined);
  const [picked, setPicked] = useState("");
  const project = projects.find((p) => p.id === picked) ?? projects[0];
  const [question, setQuestion] = useState("");
  const [invalid, setInvalid] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const ask = useMutation({
    mutationFn: (v: { projectId: string; projectName: string; text: string }) =>
      startRun(v.projectId, v.text),
    onSuccess: (run, { projectId, projectName }) => {
      setEntries((list) => [{ run, projectId, projectName }, ...list]);
      setQuestion("");
    },
  });

  const submit = (text: string) => {
    if (ask.isPending || !project) return;
    const form = validate(questionSchema, { question: text });
    setInvalid(form.ok ? "" : form.error);
    if (form.ok)
      ask.mutate({
        projectId: project.id,
        projectName: project.name,
        text: form.data.question,
      });
  };
  const error = invalid || (ask.error?.message ?? "");

  const head = (
    <div className={pageHead}>
      <div>
        <h1>AI agents</h1>
        <p>
          Let an AI use a secret without ever showing it to the AI. You approve
          each use, and it works once.
        </p>
      </div>
    </div>
  );
  if (status.isPending || isPending) return head;
  if (!status.data?.enabled || !project)
    return (
      <>
        {head}
        <p className="text-[13.5px] text-muted">
          {status.data?.enabled ? (
            <>
              The agent’s secret lives in a project.{" "}
              <Link
                to="/dashboard/projects"
                className="text-accent hover:underline"
              >
                Create one first
              </Link>
              .
            </>
          ) : (
            "The report agent is not running on this server."
          )}
        </p>
      </>
    );

  return (
    <>
      {head}
      <div className="grid max-w-[860px] gap-4">
        <section className={panel} aria-label="Ask for a report">
          <div className="grid grid-cols-2 gap-3 p-5 max-[640px]:grid-cols-1">
            {REPORTS.map(([name, about, icon]) => (
              <button
                key={name}
                className="flex cursor-pointer items-center gap-3 rounded-[10px] border border-line2 bg-transparent p-3 text-left text-ink [transition:border-color_0.12s] hover:border-accent disabled:cursor-not-allowed disabled:opacity-[0.55]"
                disabled={ask.isPending}
                onClick={() =>
                  submit(`Give me the ${name.toLowerCase()} report.`)
                }
              >
                <span className="grid size-9 flex-none place-items-center rounded-[10px] bg-accent-soft text-accent">
                  <Icon name={icon} size={17} />
                </span>
                <span className="grid min-w-0 leading-[1.35]">
                  <b className="text-[13.5px] font-semibold">{name}</b>
                  <small className="text-[12.5px] text-muted">{about}</small>
                </span>
              </button>
            ))}
          </div>
          <form
            className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              submit(question);
            }}
          >
            <input
              className={input({ className: "min-w-[220px] flex-1" })}
              placeholder="Or ask in your own words: which month was best?"
              aria-label="Your question"
              maxLength={MAX_QUESTION}
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                setInvalid("");
              }}
            />
            <select
              className={input({
                kind: "select",
                className: "w-auto max-w-[200px]",
              })}
              aria-label="Project that holds the secret"
              title="Project that holds the secret"
              value={project.id}
              onChange={(e) => setPicked(e.target.value)}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <button
              className={button({ variant: "primary", className: "h-[34px]" })}
              disabled={ask.isPending || !question.trim()}
            >
              Ask
            </button>
          </form>
        </section>

        {error && !ask.isPending && (
          <div
            role="alert"
            className="rounded-[8px] bg-danger-soft px-3 py-2.5 text-[13.5px] text-danger"
          >
            {error}
          </div>
        )}
        {ask.isPending && (
          <div
            role="status"
            className="flex items-center gap-3 px-1 text-[13.5px] text-muted"
          >
            <div className={spinner} /> The agent is reading your question…
          </div>
        )}
        {entries.map((entry) => (
          <RunCard
            key={entry.run.id}
            {...entry}
            sample={status.data?.sample ?? false}
            admin={org?.role === "admin"}
            onChange={(run) =>
              setEntries((list) =>
                list.map((e) => (e.run.id === run.id ? { ...e, run } : e)),
              )
            }
          />
        ))}
        {!entries.length && !ask.isPending && (
          <p className="px-1 text-[12.5px] leading-[1.6] text-muted">
            The reports are an example job that needs a database password. The
            numbers are made-up orders from a sample database. Your question and
            the report’s rows are sent to Groq, the password is not. Reports
            stay here until you leave the page.
          </p>
        )}
      </div>
    </>
  );
}
