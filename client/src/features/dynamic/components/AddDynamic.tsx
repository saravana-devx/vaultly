import type { Row } from "@/lib/types";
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
import { createDynamic } from "../api";
import { dynamicFormSchema, type DynamicFormInput } from "../schemas";
import { alert } from "./styles";

export function AddDynamic({
  project,
  onClose,
  onDone,
}: {
  project: Row;
  onClose: (...args: any[]) => void;
  onDone: (...args: any[]) => void;
}) {
  const { register, handleSubmit } = useForm<DynamicFormInput>({
    resolver: zodResolver(dynamicFormSchema),
    defaultValues: {
      name: "",
      env: project.environments[0]?.slug,
      admin_url: "",
      grants: "GRANT pg_read_all_data TO {{name}}",
      ttl: 60,
      max: 1440,
    },
  });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const toMinutes = { setValueAs: (v: string) => +v };
  return (
    <Modal title="New dynamic secret" onClose={onClose}>
      <form
        onSubmit={handleSubmit(async (values) => {
          setBusy(true);
          setErr("");
          try {
            await createDynamic(project.id, values);
            onDone();
          } catch (x) {
            setErr(x.message);
            setBusy(false);
          }
        })}
      >
        {err && <div className={alert()}>{err}</div>}
        <div
          style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}
        >
          <div className={field}>
            <label>Name</label>
            <input
              className={input()}
              required
              autoFocus
              {...register("name")}
              placeholder="readonly-db"
            />
          </div>
          <div className={field}>
            <label>Environment</label>
            <select className={input({ kind: "select" })} {...register("env")}>
              {project.environments.map((e: any) => (
                <option key={e.id} value={e.slug}>
                  {e.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className={field}>
          <label>
            Admin connection URL
            <span className={hint}>Needs CREATEROLE — stored encrypted</span>
          </label>
          <input
            className={input({ className: "font-mono" })}
            type="password"
            required
            autoComplete="off"
            {...register("admin_url")}
            placeholder="postgres://admin:password@db.internal:5432/app"
          />
        </div>
        <div className={field}>
          <label>
            Grants
            <span className={hint}>
              One SQL statement per line. {"{{name}}"} is the new role.
            </span>
          </label>
          <textarea
            className={input({ kind: "textarea" })}
            style={{ minHeight: 80 }}
            {...register("grants")}
            spellCheck={false}
          />
        </div>
        <div
          style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}
        >
          <div className={field}>
            <label>
              Default lifetime<span className={hint}>minutes</span>
            </label>
            <input
              className={input()}
              type="number"
              min="1"
              {...register("ttl", toMinutes)}
            />
          </div>
          <div className={field}>
            <label>
              Maximum lifetime<span className={hint}>minutes</span>
            </label>
            <input
              className={input()}
              type="number"
              min="1"
              {...register("max", toMinutes)}
            />
          </div>
        </div>
        <div className={modalActions}>
          <button type="button" className={button()} onClick={onClose}>
            Cancel
          </button>
          <button className={button({ variant: "primary" })} disabled={busy}>
            {busy ? "Checking connection…" : "Create"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
