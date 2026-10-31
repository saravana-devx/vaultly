import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/query";
import { listProjects } from "./api";

// The workspace's projects: shared by the sidebar, the command palette, the projects page and the dashboard.
export function useProjects(orgId?: string) {
  return useQuery({
    queryKey: ["projects", orgId],
    queryFn: () => listProjects(orgId!),
    enabled: !!orgId,
  });
}

// Reload the project list everywhere (after a project is created, deleted or restored).
export const refreshProjects = () =>
  queryClient.invalidateQueries({ queryKey: ["projects"] });
