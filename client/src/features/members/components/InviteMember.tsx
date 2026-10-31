import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Modal,
  button,
  field,
  hint,
  input,
  modalActions,
} from "@/components/ui";
import { createInvite } from "../api";
import {
  inviteFormSchema,
  type EnvRoles,
  type InviteFormInput,
  type SentInvite,
} from "../schemas";
import { EnvAccess } from "./EnvAccess";
import { alert } from "./styles";

export function Invite({
  orgId,
  slugs,
  onClose,
  onDone,
}: {
  orgId: string;
  slugs: string[];
  onClose: () => void;
  onDone: (invite: SentInvite) => void;
}) {
  const { register, handleSubmit, watch } = useForm<InviteFormInput>({
    resolver: zodResolver(inviteFormSchema),
    defaultValues: { email: "", role: "developer" },
  });
  const role = watch("role");
  const [env, setEnv] = useState<EnvRoles>({});
  const [err, setErr] = useState("");
  return (
    <Modal title="Invite a member" onClose={onClose} wide>
      <form
        onSubmit={handleSubmit(async (values) => {
          try {
            onDone(await createInvite(orgId, values, env));
          } catch (x) {
            setErr(x.message);
          }
        })}
      >
        {err && <div className={alert()}>{err}</div>}
        <div
          style={{ display: "grid", gridTemplateColumns: "1fr 180px", gap: 12 }}
        >
          <div className={field}>
            <label>Email</label>
            <input
              className={input()}
              {...register("email")}
              type="email"
              required
              autoFocus
              placeholder="teammate@company.com"
            />
          </div>
          <div className={field}>
            <label>Role</label>
            <select {...register("role")} className={input({ kind: "select" })}>
              <option value="admin">Admin</option>
              <option value="developer">Developer</option>
              <option value="viewer">Viewer</option>
            </select>
          </div>
        </div>
        {role !== "admin" && (
          <div className={field}>
            <label>
              Environment access
              <span className={hint}>Admins always have full access</span>
            </label>
            <EnvAccess slugs={slugs} value={env} onChange={setEnv} />
          </div>
        )}
        <div className={modalActions}>
          <button type="button" className={button()} onClick={onClose}>
            Cancel
          </button>
          <button className={button({ variant: "primary" })}>
            Send invitation
          </button>
        </div>
      </form>
    </Modal>
  );
}
