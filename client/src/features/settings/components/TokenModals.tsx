import type { UseFormReturn } from "react-hook-form";
import {
  Modal,
  button,
  copy,
  field,
  hint,
  input,
  modalActions,
  tokenbox,
} from "@/components/ui";
import type { PersonalTokenForm } from "../schemas";
import { alert } from "./styles";

export function NewTokenModal({
  form,
  err,
  onSubmit,
  onClose,
}: {
  form: UseFormReturn<PersonalTokenForm>;
  err: string;
  onSubmit: (values: PersonalTokenForm) => Promise<void>;
  onClose: () => void;
}) {
  const { register, handleSubmit } = form;
  return (
    <Modal title="New personal access token" onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)}>
        {err && <div className={alert()}>{err}</div>}
        <div className={field}>
          <label>Name</label>
          <input
            {...register("name")}
            className={input()}
            required
            autoFocus
            placeholder="laptop"
          />
        </div>
        <div className={field}>
          <label>
            Expires in<span className={hint}>days, 0 = never</span>
          </label>
          <input
            {...register("expire_days")}
            className={input()}
            type="number"
            min="0"
          />
        </div>
        <div className={modalActions}>
          <button type="button" className={button()} onClick={onClose}>
            Cancel
          </button>
          <button className={button({ variant: "primary" })}>
            Create token
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function CreatedTokenModal({
  token,
  onClose,
}: {
  token: string;
  onClose: () => void;
}) {
  return (
    <Modal title="Token created" onClose={onClose}>
      <div className={alert(true)}>
        Copy this token now — it won’t be shown again.
      </div>
      <div className={tokenbox}>{token}</div>
      <p className="font-mono text-muted" style={{ fontSize: 12.5 }}>
        curl -H "Authorization: Bearer {token.slice(0, 10)}…" /api/orgs
      </p>
      <div className={modalActions}>
        <button
          className={button()}
          onClick={async () => copy(token, "Copied")}
        >
          Copy
        </button>
        <button className={button({ variant: "primary" })} onClick={onClose}>
          Done
        </button>
      </div>
    </Modal>
  );
}
