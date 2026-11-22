import { z } from "zod";

export const changeSchema = z.looseObject({
  id: z.string(),
  env: z.string(),
  path: z.string(),
  key: z.string(),
  op: z.string().optional(),
  base_version: z.number().nullish(),
  current_version: z.number().nullish(),
  current: z.string().nullish(),
  proposed: z.string().nullish(),
  comment: z.string().nullish(),
  stale: z.boolean().optional(),
  status: z.string(),
  author: z.string().nullish(),
  author_id: z.string().nullish(),
  reviewer: z.string().nullish(),
  note: z.string().nullish(),
  created_at: z.string().optional(),
  decided_at: z.string().nullish(),
});
export type Change = z.infer<typeof changeSchema>;

export type ReviewVerb = "approve" | "reject" | "cancel";

export const reviewFormSchema = z.object({ note: z.string() });
export type ReviewFormInput = z.infer<typeof reviewFormSchema>;

// What this feature needs to know about the project it is shown in.
export interface ChangesProject {
  id: string;
  environments: { id: string; name: string; protected?: boolean }[];
}
