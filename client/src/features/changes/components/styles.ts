import { cn } from "@/components/ui";

export const STATUS_LABEL: Record<string, string> = {
  pending: "Waiting for review",
  applied: "Applied",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

const STATUS_TONE: Record<string, string> = {
  pending: "text-warn",
  applied: "text-accent",
  rejected: "text-danger",
  cancelled: "text-muted",
};

export const statusCls = (s: string) =>
  cn("text-[12.5px] font-medium", STATUS_TONE[s]);
