import { z } from "zod";

// New dynamic secret form (values as typed; lifetimes are in minutes)
export const dynamicFormSchema = z.object({
  name: z.string(),
  env: z.string().optional(),
  admin_url: z.string(),
  grants: z.string(),
  ttl: z.number(),
  max: z.number(),
});

export const dynamicConfigSchema = z.looseObject({
  id: z.string(),
  name: z.string(),
  env: z.string(),
  target: z.looseObject({
    admin_user: z.string(),
    host: z.string(),
    database: z.string(),
  }),
  default_ttl_s: z.number(),
  max_ttl_s: z.number(),
  active_leases: z.number().optional(),
});

export const leaseCredentialsSchema = z.looseObject({
  expires_at: z.string(),
  username: z.string(),
  password: z.string(),
  connection_url: z.string(),
});

export const leaseSchema = z.looseObject({
  id: z.string(),
  username: z.string(),
  state: z.string(),
  revoke_error: z.string().nullish(),
  created_by: z.string().nullish(),
  expires_at: z.string(),
  revoked_at: z.string().nullish(),
});

export type DynamicFormInput = z.infer<typeof dynamicFormSchema>;
export type DynamicConfig = z.infer<typeof dynamicConfigSchema>;
export type LeaseCredentials = z.infer<typeof leaseCredentialsSchema>;
export type Lease = z.infer<typeof leaseSchema>;
