import { z } from "zod";

export const roleSchema = z.enum(["admin", "developer", "viewer"]);

// Environment slug -> "inherit" | "none" | "viewer" | "developer".
export const envRolesSchema = z.record(z.string(), z.string());
export type EnvRoles = z.infer<typeof envRolesSchema>;

// Responses
export const memberSchema = z.looseObject({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.string(),
  env_roles: envRolesSchema.nullish(),
  joined_at: z.string().nullish(),
});
export type Member = z.infer<typeof memberSchema>;
export const memberListSchema = z.array(memberSchema);

export const envSlugsSchema = z.array(z.string());

export const pendingInviteSchema = z.looseObject({
  id: z.string(),
  email: z.string(),
  role: z.string(),
  invited_by: z.string(),
  expired: z.boolean().optional(),
  expires_at: z.string().nullish(),
});
export type PendingInvite = z.infer<typeof pendingInviteSchema>;
export const pendingInviteListSchema = z.array(pendingInviteSchema);

export const sentInviteSchema = z.looseObject({
  email: z.string(),
  link: z.string(),
});
export type SentInvite = z.infer<typeof sentInviteSchema>;

export const inviteDetailSchema = z.looseObject({
  state: z.string(),
  org: z.string(),
  invited_by: z.string(),
  role: z.string(),
  email_hint: z.string(),
  has_account: z.boolean().optional(),
});
export type InviteDetail = z.infer<typeof inviteDetailSchema>;

export const acceptedInviteSchema = z.looseObject({ org_id: z.string() });

// Form input
export const inviteFormSchema = z.object({
  email: z.string(),
  role: roleSchema,
});
export type InviteFormInput = z.infer<typeof inviteFormSchema>;
