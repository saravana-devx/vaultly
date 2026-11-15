import type { Row } from "@/lib/types";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Modal,
  button,
  check,
  cn,
  field,
  hint,
  input,
  modalActions,
  seg,
  segButton,
} from "@/components/ui";
import { createIntegration } from "../api";
import { integrationFormSchema, type IntegrationFormInput } from "../schemas";
import { PROVIDERS } from "./styles";

// Not in primitives.ts: .alert, .c-main, .c-sub and .state-line.
const alert = (warn?: boolean) =>
  cn(
    "mb-4 rounded-[8px] px-3 py-[10px] text-[13.5px]",
    warn ? "bg-warn-soft text-warn" : "bg-danger-soft text-danger",
  );

export function AddIntegration({
  project,
  onClose,
  onDone,
}: {
  project: Row;
  onClose: (...args: any[]) => void;
  onDone: (...args: any[]) => void;
}) {
  const [provider, setProvider] = useState("github");
  const { register, handleSubmit } = useForm<IntegrationFormInput>({
    resolver: zodResolver(integrationFormSchema),
    defaultValues: {
      name: "",
      env: project.environments[0]?.slug,
      path: "/",
      auto_sync: true,
    },
  });
  const [cfg, setCfg] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");
  const P = PROVIDERS[provider];
  return (
    <Modal title="Add integration" onClose={onClose}>
      <div className={seg({ className: "mb-[18px]" })}>
        {Object.entries(PROVIDERS).map(([k, v]) => (
          <button
            key={k}
            className={segButton({ on: provider === k })}
            onClick={() => {
              setProvider(k);
              setCfg({});
            }}
          >
            {v.name}
          </button>
        ))}
      </div>
      <form
        onSubmit={handleSubmit(async (values) => {
          try {
            await createIntegration(project.id, provider, values, cfg);
            onDone();
          } catch (x) {
            setErr(x.message);
          }
        })}
      >
        {err && <div className={alert()}>{err}</div>}
        <div className={field}>
          <label>Name</label>
          <input
            className={input()}
            required
            autoFocus
            {...register("name")}
            placeholder={`${P.name} – production`}
          />
        </div>
        <div
          style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}
        >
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
          <div className={field}>
            <label>
              Path<span className={hint}>and below</span>
            </label>
            <input
              className={input({ className: "font-mono" })}
              {...register("path")}
            />
          </div>
        </div>
        {P.fields.map(([k, label, type, ph]) => (
          <div className={field} key={k}>
            <label>
              {label}
              {ph && type === "password" && <span className={hint}>{ph}</span>}
            </label>
            <input
              className={input()}
              type={type}
              autoComplete="off"
              placeholder={type === "password" ? "" : ph}
              required={!label.includes("optional")}
              value={cfg[k] || ""}
              onChange={(e) => setCfg({ ...cfg, [k]: e.target.value })}
            />
          </div>
        ))}
        <label className={cn(check, "mb-4")}>
          <input type="checkbox" {...register("auto_sync")} /> Sync
          automatically when secrets change
        </label>
        <div className={modalActions}>
          <button type="button" className={button()} onClick={onClose}>
            Cancel
          </button>
          <button className={button({ variant: "primary" })}>
            Add integration
          </button>
        </div>
      </form>
    </Modal>
  );
}
