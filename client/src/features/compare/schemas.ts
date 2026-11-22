import { z } from "zod";

export const compareRowSchema = z.looseObject({
  path: z.string(),
  key: z.string(),
  status: z.string(),
  variant: z.record(z.string(), z.number()),
});
export type CompareRow = z.infer<typeof compareRowSchema>;

export const compareSchema = z.looseObject({
  envs: z.array(z.string()),
  path: z.string(),
  rows: z.array(compareRowSchema),
  summary: z.looseObject({
    missing: z.number(),
    differs: z.number(),
    same: z.number(),
  }),
});
export type CompareResult = z.infer<typeof compareSchema>;

// What this feature needs to know about the project it is shown in.
export interface CompareProject {
  id: string;
  environments: { id: string; name: string; slug: string }[];
}
