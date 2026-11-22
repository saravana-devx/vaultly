import { z } from "zod";
import { api, parse } from "@/lib/api";
import { changeSchema, type Change, type ReviewVerb } from "./schemas";

export const changesPath = (pid: string, status: "pending" | "") =>
  `/projects/${pid}/changes${status ? `?status=${status}` : ""}`;

export async function listChanges(
  pid: string,
  status: "pending" | "",
): Promise<Change[]> {
  return parse(
    z.array(changeSchema),
    await api(changesPath(pid, status)),
    "change list",
  );
}

export async function getChange(pid: string, id: string): Promise<Change> {
  return parse(
    changeSchema,
    await api(`/projects/${pid}/changes/${id}`),
    "change request",
  );
}

// approve / reject carry the reviewer's note; cancel has no body
export const reviewChange = (
  pid: string,
  id: string,
  verb: ReviewVerb,
  note: string,
) =>
  api(`/projects/${pid}/changes/${id}/${verb}`, {
    method: "POST",
    body: verb === "cancel" ? undefined : { note },
  });
