import { useQuery } from "@tanstack/react-query";
import { getAgentStatus } from "./api";

// Whether this server runs the report agent.
export const useAgentStatus = () =>
  useQuery({ queryKey: ["agent-status"], queryFn: getAgentStatus });
