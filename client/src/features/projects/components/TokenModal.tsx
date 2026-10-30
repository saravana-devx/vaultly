import type { UseFormReturn } from "react-hook-form";
import {
  Modal,
  button,
  check,
  cn,
  field,
  hint,
  input,
  modalActions,
} from "@/components/ui";
import type { Project, TokenFormInput } from "../schemas";
import { alert } from "./styles";

// The "New service token" dialog. The form state is owned by the caller.
export function TokenModal({
  project,
  form,
  err,
  onClose,
  onSubmit,
}: {
  project: Project;
  form: UseFormReturn<TokenFormInput>;
  err: string;
  onClose: () => void;
  onSubmit: (values: TokenFormInput) => Promise<void>;
}) {
  const { register, handleSubmit } = form;
  return (
    <Modal title="New service token" onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)}>
        {err && <div className={alert}>{err}</div>}
        <div className={field}>
          <label>Name</label>
          <input
            className={input()}
            required
            autoFocus
            {...register("name")}
            placeholder="github-actions"
          />
        </div>
        <div className={field}>
          <label>Environment</label>
          <select className={input({ kind: "select" })} {...register("env")}>
            {project.environments.map((e) => (
              <option key={e.id} value={e.slug}>
                {e.name}
              </option>
            ))}
          </select>
        </div>
        <div className={field}>
          <label>Path prefix</label>
          <input
            className={input({ className: "font-mono" })}
            {...register("path")}
          />
        </div>
        <div className={field}>
          <label>
            Allowed IPs
            <span className={hint}>
              Optional — addresses or CIDR ranges, separated by commas
            </span>
          </label>
          <input
            className={input({ className: "font-mono" })}
            {...register("ips")}
            placeholder="203.0.113.7, 10.0.0.0/8"
          />
        </div>
        <div className={field}>
          <label>Expires in (days, 0 = never)</label>
          <input
            className={input()}
            type="number"
            min="0"
            {...register("expire_days")}
          />
        </div>
        <label className={cn(check, "mb-[14px]")}>
          <input type="checkbox" {...register("can_write")} /> Allow writing
          secrets
        </label>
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
