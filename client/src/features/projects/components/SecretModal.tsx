import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { saveSecret, type SecretPayload } from "../api";
import {
  secretFormSchema,
  type Secret,
  type SecretFormInput,
} from "../schemas";
import {
  Modal,
  button,
  field,
  hint,
  input,
  modalActions,
} from "@/components/ui";
import { alert, alertWarn } from "./styles";

const toDateInput = (iso: string) =>
  iso ? new Date(iso).toISOString().slice(0, 10) : "";

export function SecretModal({
  pid,
  env,
  path,
  initial,
  gated,
  onClose,
  onSaved,
}: {
  pid: string;
  env: string;
  path: string;
  initial: Partial<Secret>;
  gated?: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = !!initial.id;
  const { register, handleSubmit, setValue, watch } = useForm<SecretFormInput>({
    resolver: zodResolver(secretFormSchema),
    defaultValues: {
      key: initial.key ?? "",
      value: initial.value ?? "",
      comment: initial.comment || "",
      path: initial.path || path,
      tags: (initial.tags || []).join(", "),
      expires: toDateInput(initial.expires_at ?? ""),
    },
  });
  const expires = watch("expires");
  const [err, setErr] = useState("");
  const submit = handleSubmit(async (f) => {
    const body: SecretPayload = {
      env,
      key: f.key,
      value: f.value,
      comment: f.comment,
      path: f.path,
      tags: f.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    };
    if (f.expires)
      body.expires_at = new Date(`${f.expires}T23:59:59`).toISOString();
    else if (initial.expires_at) body.clear_expiry = true;
    try {
      await saveSecret(pid, body);
      onSaved();
    } catch (x) {
      setErr(x.message);
    }
  });
  return (
    <Modal
      title={isEdit ? `Edit ${initial.key}` : "Add secret"}
      onClose={onClose}
    >
      <form onSubmit={submit}>
        {err && <div className={alert}>{err}</div>}
        {gated && (
          <div className={alertWarn}>
            <b>{env}</b> is protected. Saving opens a change request, and
            someone else has to approve it before apps see it.
          </div>
        )}
        <div className={field}>
          <label>Key</label>
          <input
            className={input({ className: "font-mono" })}
            disabled={isEdit}
            autoFocus={!isEdit}
            required
            {...register("key", {
              onChange: (e) =>
                setValue(
                  "key",
                  e.target.value.toUpperCase().replace(/[^A-Z0-9_.-]/g, "_"),
                ),
            })}
            placeholder="DATABASE_URL"
          />
        </div>
        <div className={field}>
          <label>
            Value
            <span className={hint}>
              {"Reference others with ${KEY}, ${/path/KEY} or ${env:/path/KEY}"}
            </span>
          </label>
          <textarea
            className={input({ kind: "textarea" })}
            required
            {...register("value")}
            spellCheck={false}
          />
        </div>
        <div className={field}>
          <label>Path</label>
          <input
            className={input({ className: "font-mono" })}
            disabled={isEdit}
            {...register("path")}
          />
        </div>
        {!gated && (
          <div className={field}>
            <label>
              Tags<span className={hint}>Comma separated</span>
            </label>
            <input
              className={input()}
              {...register("tags")}
              placeholder="database, stripe"
            />
          </div>
        )}
        {!gated && (
          <div className={field}>
            <label>
              Expires
              <span className={hint}>
                Optional — expired secrets stop being served to apps
              </span>
            </label>
            <div className="flex gap-2">
              <input
                className={input({ kind: "date" })}
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                {...register("expires")}
              />
              {expires && (
                <button
                  type="button"
                  className={button()}
                  onClick={() => setValue("expires", "")}
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        )}
        <div className={field}>
          <label>
            Comment<span className={hint}>Optional</span>
          </label>
          <input className={input()} {...register("comment")} />
        </div>
        <div className={modalActions}>
          <button type="button" className={button()} onClick={onClose}>
            Cancel
          </button>
          <button className={button({ variant: "primary" })}>
            {gated ? "Request change" : "Save"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
