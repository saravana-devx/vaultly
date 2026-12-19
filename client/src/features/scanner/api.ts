import { api, parse } from "@/lib/api";
import { scanSchema, type ScanResult } from "./schemas";

export async function scanText(
  filename: string,
  content: string,
): Promise<ScanResult> {
  return parse(
    scanSchema,
    await api("/scanner/scan", {
      method: "POST",
      body: { filename, content },
      quiet: true,
    }),
    "scan",
  );
}
