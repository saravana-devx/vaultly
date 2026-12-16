import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Modal, button, field, input, modalActions } from "@/components/ui";
import { createPasskey, guessDeviceName } from "@/lib/webauthn";
import { finishPasskeyRegistration, passkeyRegistrationOptions } from "../api";
import {
  passkeyFormSchema,
  type PasskeyAdded,
  type PasskeyForm,
} from "../schemas";
import { alert } from "./styles";

/**
 * Names the passkey, then runs the browser's "create a passkey" prompt. The server's options are
 * fetched when the dialog opens, so the click on "Create passkey" goes straight to the prompt.
 */
export function AddPasskeyModal({
  onAdded,
  onClose,
}: {
  onAdded: (r: PasskeyAdded) => void;
  onClose: () => void;
}) {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const options = useRef<Promise<any> | null>(null);
  const { register, handleSubmit } = useForm<PasskeyForm>({
    resolver: zodResolver(passkeyFormSchema),
    defaultValues: { name: guessDeviceName() },
  });

  const prefetch = () => {
    options.current = passkeyRegistrationOptions();
    options.current.catch(() => {}); // reported on submit
  };
  useEffect(prefetch, []);

  const submit = async ({ name }: PasskeyForm) => {
    setErr("");
    setBusy(true);
    try {
      const opts = await (options.current ?? passkeyRegistrationOptions());
      options.current = null;
      const credential = await createPasskey(opts);
      onAdded(await finishPasskeyRegistration(name.trim(), credential));
    } catch (x) {
      setErr(x.message);
      prefetch(); // each set of options answers once
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Add a passkey" onClose={onClose}>
      <form onSubmit={handleSubmit(submit)}>
        {err && (
          <div className={alert()} role="alert">
            {err}
          </div>
        )}
        <p className="text-muted" style={{ fontSize: 13.5, marginTop: 0 }}>
          Your browser will ask for your fingerprint, face or device PIN, or for
          a security key. The private key stays on that device.
        </p>
        <div className={field}>
          <label>Name</label>
          <input
            {...register("name")}
            className={input()}
            required
            maxLength={64}
            autoFocus
            placeholder="MacBook Touch ID"
          />
        </div>
        <div className={modalActions}>
          <button type="button" className={button()} onClick={onClose}>
            Cancel
          </button>
          <button className={button({ variant: "primary" })} disabled={busy}>
            Create passkey
          </button>
        </div>
      </form>
    </Modal>
  );
}
