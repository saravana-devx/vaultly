import type { DocPage } from "./parts";
import { introduction } from "./pages/introduction";
import { quickstart } from "./pages/quickstart";
import { workspacesAccess } from "./pages/workspaces-access";
import { secrets } from "./pages/secrets";
import { tokens } from "./pages/tokens";
import { dynamicSecrets } from "./pages/dynamic-secrets";
import { integrations } from "./pages/integrations";
import { auditLog } from "./pages/audit-log";
import { cli } from "./pages/cli";
import { api } from "./pages/api";
import { security } from "./pages/security";
import { selfHosting } from "./pages/self-hosting";

// Docs pages in sidebar order; each page lives in its own file under ./pages.
export const PAGES: DocPage[] = [
  introduction,
  quickstart,
  workspacesAccess,
  secrets,
  tokens,
  dynamicSecrets,
  integrations,
  auditLog,
  cli,
  api,
  security,
  selfHosting,
];
