import { api, parse } from "@/lib/api";
import {
  acceptedInviteSchema,
  envSlugsSchema,
  inviteDetailSchema,
  memberListSchema,
  pendingInviteListSchema,
  sentInviteSchema,
  type EnvRoles,
  type InviteDetail,
  type InviteFormInput,
  type Member,
  type PendingInvite,
  type SentInvite,
} from "./schemas";

export async function listMembers(orgId: string): Promise<Member[]> {
  return parse(
    memberListSchema,
    await api(`/orgs/${orgId}/members`),
    "members",
  );
}

export async function listEnvSlugs(orgId: string): Promise<string[]> {
  return parse(
    envSlugsSchema,
    await api(`/orgs/${orgId}/env-slugs`),
    "environment slugs",
  );
}

export async function listInvites(orgId: string): Promise<PendingInvite[]> {
  return parse(
    pendingInviteListSchema,
    await api(`/orgs/${orgId}/invites`),
    "invitations",
  );
}

export function updateMemberRole(
  orgId: string,
  memberId: string,
  role: string,
) {
  return api(`/orgs/${orgId}/members/${memberId}`, {
    method: "PATCH",
    body: { role },
  });
}

export function removeMember(orgId: string, memberId: string) {
  return api(`/orgs/${orgId}/members/${memberId}`, { method: "DELETE" });
}

export function setEnvRoles(orgId: string, memberId: string, roles: EnvRoles) {
  return api(`/orgs/${orgId}/members/${memberId}/env-roles`, {
    method: "PUT",
    body: { roles },
  });
}

export async function createInvite(
  orgId: string,
  input: InviteFormInput,
  envRoles: EnvRoles,
): Promise<SentInvite> {
  const d = await api(`/orgs/${orgId}/invites`, {
    method: "POST",
    body: { ...input, env_roles: envRoles },
  });
  return parse(sentInviteSchema, d, "invitation");
}

export function revokeInvite(orgId: string, inviteId: string) {
  return api(`/orgs/${orgId}/invites/${inviteId}`, { method: "DELETE" });
}

export async function getInvite(token: string): Promise<InviteDetail> {
  const d = await api(`/invites/${token}`, { auth: false });
  return parse(inviteDetailSchema, d, "invitation");
}

export async function acceptInvite(token: string): Promise<string> {
  const d = await api(`/invites/${token}/accept`, { method: "POST" });
  return parse(acceptedInviteSchema, d, "accepted invitation").org_id;
}
