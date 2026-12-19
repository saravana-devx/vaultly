import { useQuery } from "@tanstack/react-query";
import { getAssistantStatus } from "./api";

// Whether this server has the assistant turned on. It only changes when the server restarts.
// The endpoint needs a signed-in user.
export const useAssistantStatus = (signedIn: boolean) =>
  useQuery({
    queryKey: ["assistant-status"],
    queryFn: getAssistantStatus,
    staleTime: Infinity,
    enabled: signedIn,
  });
