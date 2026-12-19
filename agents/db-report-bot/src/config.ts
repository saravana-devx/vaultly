export const AGENT_NAME = "db-report-bot";

export interface SecretLocation {
  project: string;
  environment: string;
  path: string;
}

/** The only secrets the agent may ask for. Anything else is refused before a human is even asked. */
export const SECRETS: Record<string, SecretLocation> = {
  REPORTS_DB_URL: {
    project: "payments-api",
    environment: "dev",
    path: "/agents",
  },
};

/** Looks a name up in an allowlist. A plain o[name] would also find "constructor" and "__proto__". */
export const listed = <T>(list: Record<string, T>, name: string) =>
  Object.hasOwn(list, name) ? list[name] : undefined;

export const env = (name: string, fallback?: string): string => {
  const v = process.env[name] || fallback;
  if (!v) throw new Error(`${name} is required`);
  return v;
};
