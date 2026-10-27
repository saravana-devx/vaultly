import { api, parse } from "@/lib/api";
import { orgListSchema, type AuthOrg } from "./schemas";

export async function listOrgs(): Promise<AuthOrg[]> {
  return parse(orgListSchema, await api("/orgs"), "organizations");
}

/** Ends the server session without touching the in-memory token (used by "Switch account"). */
export function logoutRequest() {
  return api("/auth/logout", { method: "POST", auth: false });
}
