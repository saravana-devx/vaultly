import type { Row } from "@/lib/types";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/features/auth";
import { refreshProjects, useProjects } from "@/features/projects";
import { queryClient } from "@/lib/query";
import { shortName, toast, pageHead } from "@/components/ui";
import { createSampleProject, getStats } from "../api";
import type { AttentionItem } from "../schemas";
import { ProjectsCard } from "../components/ProjectsCard";
import { Hero } from "../components/Hero";
import { NeedsAttention } from "../components/NeedsAttention";
import { RecentActivity } from "../components/RecentActivity";
import { ActivityCard } from "../components/ActivityCard";
import { Onboarding } from "../components/Onboarding";
import { StatCards } from "../components/StatCards";

export default function Dashboard() {
  const { org, orgId, user } = useAuth();
  const [range, setRange] = useState(14);
  const [allAttn, setAllAttn] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const nav = useNavigate();
  const admin = org?.role === "admin";

  const stats =
    useQuery({
      queryKey: ["stats", orgId],
      queryFn: () => getStats(orgId!),
      enabled: !!orgId,
    }).data ?? null;
  const projectsQuery = useProjects(orgId ?? undefined);
  // a failed project list shows as empty, as before
  const projects = projectsQuery.data ?? (projectsQuery.isError ? [] : null);

  const attention = useMemo(() => {
    const urgency = (a: AttentionItem) =>
      /expired/i.test(a.reason)
        ? -1
        : Number(a.reason.match(/\d+/)?.[0] ?? 999);
    return [...(stats?.attention || [])].sort(
      (a, b) => urgency(a) - urgency(b),
    );
  }, [stats]);
  const series = stats ? stats.activity.slice(-range) : null;
  const total = series?.reduce((a: any, d: any) => a + d.count, 0);
  const maxSecrets = Math.max(
    1,
    ...(projects || []).map((p: Row) => p.secret_count),
  );
  const expiringTokens = attention.filter((a) => a.kind === "token").length;
  const onboarding =
    stats &&
    (stats.projects === 0 || stats.secrets === 0 || stats.tokens === 0);
  const first = projects?.[0]
    ? `/dashboard/projects/${projects[0].id}`
    : "/dashboard/projects";
  const steps =
    onboarding &&
    ([
      [
        "Create a project",
        "Each project gets its own encryption key.",
        stats.projects > 0,
        "/dashboard/projects?new=1",
      ],
      [
        "Add your first secrets",
        "One by one, or import a .env file.",
        stats.secrets > 0,
        first,
      ],
      [
        "Create a service token",
        "Lets CI or your app fetch secrets without a login.",
        stats.tokens > 0,
        first,
      ],
    ] as [string, string, boolean, string][]);
  // One click gives a new workspace something to look at: a project with a few made-up secrets.
  const loadSample = async () => {
    setSeeding(true);
    try {
      const p = await createSampleProject(orgId!);
      refreshProjects();
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      toast("Sample project created with five example secrets");
      nav(`/dashboard/projects/${p.id}`);
    } catch (x: any) {
      toast.error(x.message || "Could not create the sample project");
    } finally {
      setSeeding(false);
    }
  };
  const shownAttn = allAttn ? attention : attention.slice(0, 4);

  const envCount = (projects || []).reduce(
    (n: any, p: any) => n + p.environments.length,
    0,
  );
  const perProject =
    stats && stats.projects ? Math.round(stats.secrets / stats.projects) : 0;
  const hello =
    new Date().getHours() < 12
      ? "Good morning"
      : new Date().getHours() < 18
        ? "Good afternoon"
        : "Good evening";

  return (
    <>
      <div className={pageHead}>
        <div>
          <h1>
            {hello}, {shortName(user?.name)}
          </h1>
          <p>Here is what is happening in {org?.name}.</p>
        </div>
      </div>

      <Hero
        stats={stats}
        projects={projects}
        admin={admin}
        first={first}
        envCount={envCount}
      />

      <Onboarding
        stats={stats}
        seeding={seeding}
        admin={admin}
        steps={steps}
        loadSample={loadSample}
      />

      <ActivityCard
        stats={stats}
        range={range}
        setRange={setRange}
        attention={attention}
        series={series}
        total={total}
      />

      <StatCards
        org={org}
        stats={stats}
        projects={projects}
        admin={admin}
        attention={attention}
        expiringTokens={expiringTokens}
        envCount={envCount}
        perProject={perProject}
      />

      <div className="mb-4 grid grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] items-start gap-4 max-[1100px]:grid-cols-[1fr]">
        <RecentActivity org={org} user={user} stats={stats} admin={admin} />

        <NeedsAttention
          stats={stats}
          projects={projects}
          allAttn={allAttn}
          setAllAttn={setAllAttn}
          admin={admin}
          attention={attention}
          shownAttn={shownAttn}
        />
      </div>

      <ProjectsCard projects={projects} maxSecrets={maxSecrets} />
    </>
  );
}
