import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, Link } from "react-router-dom";
import { getProject } from "../api";
import {
  Avatar,
  Icon,
  cn,
  spinner,
  tab as tab_,
  tabCount,
  tabs,
} from "@/components/ui";
import { Integrations } from "@/features/integrations";
import { Webhooks } from "@/features/webhooks";
import { Dynamic } from "@/features/dynamic";
import { Compare } from "@/features/compare";
import { Changes, listChanges } from "@/features/changes";
import { Secrets } from "../components/SecretsTab";
import { Tokens } from "../components/TokensTab";
import { Settings } from "../components/SettingsTab";

export default function Project() {
  const { pid } = useParams();
  const nav = useNavigate();
  const [env, setEnv] = useState("");
  const [tab, setTab] = useState("secrets");

  const projectQuery = useQuery({
    queryKey: [`/projects/${pid}`],
    queryFn: () => getProject(pid!),
  });
  const project = projectQuery.data ?? null;
  const load = projectQuery.refetch;
  // same request as the Changes tab's pending list, so approving there updates the count here
  const pendingQuery = useQuery({
    queryKey: [`/projects/${pid}/changes?status=pending`],
    queryFn: () => listChanges(pid!, "pending"),
  });
  const pending = pendingQuery.data?.length ?? 0;

  // a different project starts on its Secrets tab
  useEffect(() => {
    setTab("secrets");
    setEnv("");
  }, [pid]);
  // keep the picked environment if it still exists, else the first one
  useEffect(() => {
    if (!project) return;
    setEnv((e) =>
      project.environments.some((x) => x.slug === e)
        ? e
        : project.environments[0]?.slug || "",
    );
  }, [project]);
  // a project that can't be opened (deleted, no access) sends you back to the list
  useEffect(() => {
    if (projectQuery.isError) nav("/dashboard/projects");
  }, [projectQuery.isError, nav]);
  if (!project) return <div className={cn(spinner, "m-10")} />;
  const admin = project.role === "admin";
  const canWrite = project.role !== "viewer";

  return (
    <>
      <div className="flex items-center gap-2 pt-[22px] text-[12.5px] text-muted">
        <Link to="/dashboard/projects" className="hover:text-ink">
          Projects
        </Link>
        <Icon name="right" size={12} />
        <b className="font-medium text-ink">{project.name}</b>
      </div>
      <div className="flex items-center gap-[14px] pt-4 pb-[14px]">
        <Avatar name={project.name} square size={40} />
        <div>
          <h1 className="text-[20px] leading-[1.2] font-semibold tracking-[-0.015em]">
            {project.name}
          </h1>
          <div className="text-[13px] text-muted">
            {project.environments.length} environments ·{" "}
            <span className="capitalize">{project.role}</span> access
          </div>
        </div>
      </div>
      <div className={tabs()}>
        <button
          role="tab"
          aria-selected={tab === "secrets"}
          className={tab_({ active: tab === "secrets" })}
          onClick={() => setTab("secrets")}
        >
          Secrets
        </button>
        {project.environments.length > 1 && (
          <button
            role="tab"
            aria-selected={tab === "compare"}
            className={tab_({ active: tab === "compare" })}
            onClick={() => setTab("compare")}
          >
            Compare
          </button>
        )}
        {(pending > 0 || project.environments.some((e) => e.protected)) && (
          <button
            role="tab"
            aria-selected={tab === "changes"}
            className={tab_({ active: tab === "changes" })}
            onClick={() => setTab("changes")}
          >
            Changes
            {pending > 0 && <span className={tabCount}>{pending}</span>}
          </button>
        )}
        {admin && (
          <button
            role="tab"
            aria-selected={tab === "tokens"}
            className={tab_({ active: tab === "tokens" })}
            onClick={() => setTab("tokens")}
          >
            Service tokens
          </button>
        )}
        {admin && (
          <button
            role="tab"
            aria-selected={tab === "dynamic"}
            className={tab_({ active: tab === "dynamic" })}
            onClick={() => setTab("dynamic")}
          >
            Dynamic secrets
          </button>
        )}
        {admin && (
          <button
            role="tab"
            aria-selected={tab === "integrations"}
            className={tab_({ active: tab === "integrations" })}
            onClick={() => setTab("integrations")}
          >
            Integrations
          </button>
        )}
        {admin && (
          <button
            role="tab"
            aria-selected={tab === "webhooks"}
            className={tab_({ active: tab === "webhooks" })}
            onClick={() => setTab("webhooks")}
          >
            Webhooks
          </button>
        )}
        {admin && (
          <button
            role="tab"
            aria-selected={tab === "settings"}
            className={tab_({ active: tab === "settings" })}
            onClick={() => setTab("settings")}
          >
            Settings
          </button>
        )}
      </div>
      {tab === "secrets" && (
        <Secrets
          project={project}
          env={env}
          setEnv={setEnv}
          canWrite={canWrite}
        />
      )}
      {tab === "compare" && <Compare project={project} />}
      {tab === "changes" && <Changes project={project} />}
      {tab === "tokens" && <Tokens project={project} />}
      {tab === "dynamic" && <Dynamic project={project} />}
      {tab === "integrations" && <Integrations project={project} />}
      {tab === "webhooks" && <Webhooks project={project} />}
      {tab === "settings" && (
        <Settings project={project} reload={load} nav={nav} />
      )}
    </>
  );
}
