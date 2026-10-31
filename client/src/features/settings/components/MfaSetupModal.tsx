import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Modal,
  button,
  cn,
  field,
  input,
  modalActions,
  tokenbox,
} from "@/components/ui";
import {
  mfaEnableSchema,
  type MfaEnableInput,
  type MfaSetup,
} from "../schemas";
import { alert } from "./styles";

export function MfaSetupModal({
  setup,
  err,
  onSubmit,
  onClose,
}: {
  setup: MfaSetup;
  err: string;
  onSubmit: (values: MfaEnableInput) => Promise<void>;
  onClose: () => void;
}) {
  const { register, handleSubmit } = useForm<MfaEnableInput>({
    resolver: zodResolver(mfaEnableSchema),
    defaultValues: { code: "" },
  });
  return (
    <Modal title="Set up two-factor sign-in" onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)}>
        {err && <div className={alert()}>{err}</div>}
        <p className="text-muted" style={{ fontSize: 13.5, marginTop: 0 }}>
          1. Scan this code with your authenticator app.
        </p>
        <img
          className="m-[4px_auto_12px] block rounded-lg bg-white p-2 [image-rendering:pixelated]"
          src={setup.qr_png}
          alt="QR code for your authenticator app"
          width={192}
          height={192}
        />
        <details className="mb-[14px] text-[13px] text-ink2 [&_summary]:cursor-pointer">
          <summary>Can’t scan it? Enter the key by hand</summary>
          <div className={cn(tokenbox, "text-center tracking-[0.05em]")}>
            {setup.secret.match(/.{1,4}/g)?.join(" ")}
          </div>
        </details>
        <div className={field}>
          <label>2. Enter the 6-digit code it shows</label>
          <input
            {...register("code")}
            className={input({
              className: "text-center font-mono text-[18px] tracking-[0.25em]",
            })}
            required
            autoFocus
            autoComplete="one-time-code"
            inputMode="numeric"
            pattern="[0-9 ]{6,7}"
            maxLength={7}
            placeholder="123 456"
          />
        </div>
        <div className={modalActions}>
          <button type="button" className={button()} onClick={onClose}>
            Cancel
          </button>
          <button className={button({ variant: "primary" })}>Turn on</button>
        </div>
      </form>
    </Modal>
  );
}
