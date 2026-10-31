import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Modal, button, field, input, modalActions } from "@/components/ui";
import { mfaActionSchema, type MfaActionInput } from "../schemas";
import { alert } from "./styles";

export function MfaActionModal({
  action,
  err,
  onSubmit,
  onClose,
}: {
  action: "disable" | "regen";
  err: string;
  onSubmit: (values: MfaActionInput) => Promise<void>;
  onClose: () => void;
}) {
  const { register, handleSubmit } = useForm<MfaActionInput>({
    resolver: zodResolver(mfaActionSchema),
    defaultValues: { password: "", code: "" },
  });
  return (
    <Modal
      title={
        action === "disable"
          ? "Turn off two-factor sign-in"
          : "Create new recovery codes"
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit(onSubmit)}>
        {err && <div className={alert()}>{err}</div>}
        <p className="text-muted" style={{ fontSize: 13.5, marginTop: 0 }}>
          {action === "disable"
            ? "Your recovery codes will be deleted too."
            : "Your current recovery codes will stop working."}
        </p>
        {action === "disable" && (
          <div className={field}>
            <label>Password</label>
            <input
              {...register("password")}
              className={input()}
              type="password"
              required
              autoFocus
              autoComplete="current-password"
            />
          </div>
        )}
        <div className={field}>
          <label>Code from your app, or a recovery code</label>
          <input
            {...register("code")}
            className={input({ className: "font-mono" })}
            required
            autoFocus={action !== "disable"}
            autoComplete="one-time-code"
            spellCheck={false}
          />
        </div>
        <div className={modalActions}>
          <button type="button" className={button()} onClick={onClose}>
            Cancel
          </button>
          <button
            className={button({
              variant: action === "disable" ? "danger" : "primary",
            })}
          >
            {action === "disable" ? "Turn off" : "Create codes"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
