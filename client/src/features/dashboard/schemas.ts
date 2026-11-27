import { z } from "zod";

export const attentionItemSchema = z.looseObject({
  kind: z.string(),
  reason: z.string(),
});

export const statsSchema = z.looseObject({
  projects: z.number(),
  secrets: z.number(),
  tokens: z.number(),
  attention: z.array(attentionItemSchema).optional(),
  activity: z.array(z.looseObject({ count: z.number() })),
});

// the project the sample-data helper creates: only the fields it reads
export const sampleProjectSchema = z.looseObject({
  id: z.string(),
  environments: z.array(z.looseObject({ slug: z.string() })).optional(),
});

export type AttentionItem = z.infer<typeof attentionItemSchema>;
export type Stats = z.infer<typeof statsSchema>;
export type SampleProject = z.infer<typeof sampleProjectSchema>;
