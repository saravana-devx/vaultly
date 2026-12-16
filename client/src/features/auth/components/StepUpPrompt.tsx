import { useEffect, useRef, useState } from "react";
import {
  Icon,
  Modal,
  button,
  field,
  input,
  modalActions,
} from "@/components/ui";
import { rememberStepUp, setStepUpHandler } from "@/lib/api";
import { getPasskey } from "@/lib/webauthn";
import { finishStepUp, stepUpOptions, stepUpWithCode } from "../api";

const alert =
  "mb-4 rounded-[8px] bg-danger-soft px-3 py-[10px] text-[13.5px] text-danger";

/**
 * Mounted once. When a sensitive request (reveal, delete, export) comes back with
 * "X-Step-Up: required", the API client opens this dialog and waits. A passkey (or, as a
 * fallback, an authenticator-app or recovery code) earns a 5-minute token; the request is
 * then retried. Closing the dialog fails the request with the server's message.
 */
export function StepUpPrompt() {
  const [open, setOpen] = useState(false);
  const [useCode, setUseCode] = useState(false);
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const resolver = useRef<((ok: boolean) => void) | null>(null);
  const options = useRef<Promise<any> | null>(null);

  const prefetch = () => {
    options.current = stepUpOptions();
    options.current.catch(() => {}); // reported when the button is clicked
  };

  useEffect(() => {
    setStepUpHandler(
      () =>
        new Promise<boolean>((resolve) => {
          resolver.current = resolve;
          setErr("");
          setCode("");
          setUseCode(false);
          prefetch();
          setOpen(true);
        }),
    );
    return () => setStepUpHandler(null);
  }, []);

  const finish = (ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    options.current = null;
    setOpen(false);
  };

  const run = async (
    fn: () => Promise<{ step_up_token: string; expires_in: number }>,
  ) => {
    setErr("");
    setBusy(true);
    try {
      const r = await fn();
      rememberStepUp(r.step_up_token, r.expires_in);
      finish(true);
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };

  const withPasskey = () =>
    run(async () => {
      try {
        const opts = await (options.current ?? stepUpOptions());
        options.current = null;
        return await finishStepUp(await getPasskey(opts));
      } catch (x) {
        prefetch(); // each set of options answers once
        throw x;
      }
    });

  if (!open) return null;
  return (
    <Modal title="Confirm it’s you" onClose={() => finish(false)}>
      {err && (
        <div className={alert} role="alert">
          {err}
        </div>
      )}
      <p className="text-muted" style={{ fontSize: 13.5, marginTop: 0 }}>
        This action needs a fresh check. You won’t be asked again for 5 minutes.
      </p>
      {useCode ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(() => stepUpWithCode(code));
          }}
        >
          <div className={field}>
            <label>Code from your authenticator app, or a recovery code</label>
            <input
              className={input({ className: "font-mono" })}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              autoFocus
              autoComplete="one-time-code"
              spellCheck={false}
            />
          </div>
          <div className={modalActions}>
            <button
              type="button"
              className={button()}
              onClick={() => setUseCode(false)}
            >
              Use passkey instead
            </button>
            <button className={button({ variant: "primary" })} disabled={busy}>
              Verify
            </button>
          </div>
        </form>
      ) : (
        <div className={modalActions}>
          <button
            type="button"
            className={button()}
            onClick={() => {
              setErr("");
              setUseCode(true);
            }}
          >
            Use a code instead
          </button>
          <button
            type="button"
            className={button({ variant: "primary" })}
            onClick={withPasskey}
            disabled={busy}
            autoFocus
          >
            <Icon name="key2" size={15} /> Use passkey
          </button>
        </div>
      )}
    </Modal>
  );
}
