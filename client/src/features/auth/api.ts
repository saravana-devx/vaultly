import { api, parse } from "@/lib/api";
import {
  orgListSchema,
  stepUpSchema,
  type AuthOrg,
  type StepUp,
} from "./schemas";

export async function listOrgs(): Promise<AuthOrg[]> {
  return parse(orgListSchema, await api("/orgs"), "organizations");
}

/** Ends the server session without touching the in-memory token (used by "Switch account"). */
export function logoutRequest() {
  return api("/auth/logout", { method: "POST", auth: false });
}

// Step-up: re-verify before sensitive actions. Each returns a 5-minute token for the X-Step-Up header.
export const stepUpOptions = () =>
  api("/me/step-up/begin", { method: "POST", quiet: true });

export async function finishStepUp(credential: unknown): Promise<StepUp> {
  return parse(
    stepUpSchema,
    await api("/me/step-up/finish", {
      method: "POST",
      body: { credential },
      quiet: true,
    }),
    "step-up",
  );
}

export async function stepUpWithCode(code: string): Promise<StepUp> {
  return parse(
    stepUpSchema,
    await api("/me/step-up/code", {
      method: "POST",
      body: { code },
      quiet: true,
    }),
    "step-up",
  );
}
