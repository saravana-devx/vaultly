import { api, apiBlob, apiForm, parse } from "@/lib/api";
import {
  createdTokenSchema,
  mfaStatusSchema,
  mfaSetupSchema,
  personalTokenListSchema,
  recoveryCodesSchema,
  restoreResultSchema,
  type MfaActionInput,
  type MfaEnableInput,
  type MfaSetup,
  type MfaStatus,
  type PersonalToken,
  type RestoreResult,
} from "./schemas";

export const mfaKey = ["/me/mfa"];
export const personalTokensKey = ["/me/tokens"];

export async function getMfaStatus(): Promise<MfaStatus> {
  return parse(mfaStatusSchema, await api("/me/mfa"), "two-factor status");
}

export async function startMfaSetup(): Promise<MfaSetup> {
  return parse(
    mfaSetupSchema,
    await api("/me/mfa/setup", { method: "POST", quiet: true }),
    "two-factor setup",
  );
}

export async function enableMfa(input: MfaEnableInput): Promise<string[]> {
  const d = await api("/me/mfa/enable", {
    method: "POST",
    body: { code: input.code },
  });
  return parse(recoveryCodesSchema, d, "recovery codes").recovery_codes;
}

export async function disableMfa(input: MfaActionInput): Promise<void> {
  await api("/me/mfa/disable", {
    method: "POST",
    body: { password: input.password, code: input.code },
  });
}

export async function regenerateRecoveryCodes(code: string): Promise<string[]> {
  const d = await api("/me/mfa/recovery-codes", {
    method: "POST",
    body: { code },
  });
  return parse(recoveryCodesSchema, d, "recovery codes").recovery_codes;
}

export async function listPersonalTokens(): Promise<PersonalToken[]> {
  return parse(
    personalTokenListSchema,
    await api("/me/tokens"),
    "personal tokens",
  );
}

export async function createPersonalToken(input: {
  name: string;
  expire_days: number;
}): Promise<string> {
  const d = await api("/me/tokens", { method: "POST", body: input });
  return parse(createdTokenSchema, d, "created token").token;
}

export async function revokePersonalToken(id: string): Promise<void> {
  await api(`/me/tokens/${id}`, { method: "DELETE" });
}

export function downloadBackup(
  orgId: string,
  passphrase: string,
): Promise<Blob> {
  return apiBlob(`/orgs/${orgId}/backup`, { passphrase });
}

export async function restoreBackup(
  orgId: string,
  file: File,
  passphrase: string,
): Promise<RestoreResult> {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("passphrase", passphrase);
  return parse(
    restoreResultSchema,
    await apiForm(`/orgs/${orgId}/restore`, fd),
    "restore result",
  );
}
