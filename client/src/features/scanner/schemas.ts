import { z } from "zod";

export const findingSchema = z.looseObject({
  line: z.number(),
  rule: z.string(),
  type: z.string(),
  severity: z.enum(["high", "medium", "low"]),
  preview: z.string(), // masked by the server
  fix: z.string(),
});
export type Finding = z.infer<typeof findingSchema>;

export const scanSchema = z.looseObject({
  findings: z.array(findingSchema),
  counts: z.looseObject({
    high: z.number(),
    medium: z.number(),
    low: z.number(),
  }),
  ignored: z.number(),
  truncated: z.boolean(),
  risk_summary: z.string().optional(),
});
export type ScanResult = z.infer<typeof scanSchema>;

// Same limit as the server (internal/scanner/service.go), in bytes.
export const MAX_CONTENT = 200 * 1024;
export const byteLength = (s: string) => new TextEncoder().encode(s).length;
