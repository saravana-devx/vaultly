export const PROVIDERS: Record<
  string,
  { name: string; blurb: string; fields: string[][] }
> = {
  github: {
    name: "GitHub Actions",
    blurb: "Repository or environment secrets",
    fields: [
      [
        "token",
        "Personal access token",
        "password",
        "Needs repo scope (or Actions secrets: write)",
      ],
      ["repo", "Repository", "text", "owner/name"],
      ["environment", "GitHub environment (optional)", "text", "production"],
    ],
  },
  vercel: {
    name: "Vercel",
    blurb: "Project environment variables",
    fields: [
      ["token", "Access token", "password", ""],
      ["project_id", "Project ID or name", "text", "prj_…"],
      ["team_id", "Team ID (optional)", "text", "team_…"],
      ["target", "Targets", "text", "production, preview"],
    ],
  },
  railway: {
    name: "Railway",
    blurb: "Service variables",
    fields: [
      ["token", "API token", "password", ""],
      ["project_id", "Project ID", "text", ""],
      ["environment_id", "Environment ID", "text", ""],
      ["service_id", "Service ID (optional)", "text", ""],
    ],
  },
};
