import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Icon, plural, badge, button } from "@/components/ui";
import {
  disableMfa,
  enableMfa,
  getMfaStatus,
  listPasskeys,
  mfaKey,
  passkeysKey,
  regenerateRecoveryCodes,
  startMfaSetup,
} from "../api";
import type { MfaActionInput, MfaEnableInput, MfaSetup } from "../schemas";
import { MfaActionModal } from "./MfaActionModal";
import { MfaSetupModal } from "./MfaSetupModal";
import { RecoveryCodesModal } from "./RecoveryCodesModal";
import { alert, sect, section } from "./styles";

export function TwoFactor() {
  const [setup, setSetup] = useState<MfaSetup | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [action, setAction] = useState<"disable" | "regen" | null>(null);
  const [err, setErr] = useState("");
  const { data: st = null, refetch: load } = useQuery({
    queryKey: mfaKey,
    queryFn: getMfaStatus,
  });
  const { data: passkeys = [] } = useQuery({
    queryKey: passkeysKey,
    queryFn: listPasskeys,
  });

  const start = async () => {
    setErr("");
    setSetup(await startMfaSetup());
  };
  const confirm = async (values: MfaEnableInput) => {
    setErr("");
    try {
      setCodes(await enableMfa(values));
      setSetup(null);
      load();
    } catch (x) {
      setErr(x.message);
    }
  };
  const act = async (values: MfaActionInput) => {
    setErr("");
    try {
      if (action === "disable") await disableMfa(values);
      else setCodes(await regenerateRecoveryCodes(values.code));
      setAction(null);
      load();
    } catch (x) {
      setErr(x.message);
    }
  };

  return (
    <section className={section}>
      <div className={sect}>
        <div>
          <h2>Authenticator app</h2>
          <small>
            Ask for a code from an authenticator app (1Password, Google
            Authenticator, Authy…) after your password. Works alongside
            passkeys.
          </small>
        </div>
        {st && !st.enabled && (
          <button className={button({ variant: "primary" })} onClick={start}>
            <Icon name="shield" size={15} /> Turn on
          </button>
        )}
      </div>
      {st &&
        (st.enabled ? (
          <div className="flex flex-wrap items-start justify-between gap-4 text-[13.5px]">
            <div>
              <span className={badge({ tone: "ok" })}>On</span>{" "}
              <span className="text-muted">
                since{" "}
                {new Date(st.enabled_at!).toLocaleDateString(undefined, {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}{" "}
                · {plural(st.recovery_codes_left!, "recovery code")} left
              </span>
              {st.recovery_codes_left! <= 3 && (
                <div className={alert(true)} style={{ margin: "12px 0 0" }}>
                  You are running low on recovery codes. Create new ones.
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <button
                className={button()}
                onClick={() => {
                  setErr("");
                  setAction("regen");
                }}
              >
                New recovery codes
              </button>
              <button
                className={button({ variant: "danger" })}
                onClick={() => {
                  setErr("");
                  setAction("disable");
                }}
              >
                Turn off
              </button>
            </div>
          </div>
        ) : (
          <p className="text-muted" style={{ fontSize: 13.5 }}>
            {passkeys.length
              ? "Off. Your passkeys protect sign-in."
              : "Off. Anyone with your password can sign in."}
          </p>
        ))}

      {setup && (
        <MfaSetupModal
          setup={setup}
          err={err}
          onSubmit={confirm}
          onClose={() => setSetup(null)}
        />
      )}
      {codes && (
        <RecoveryCodesModal codes={codes} onClose={() => setCodes(null)} />
      )}
      {action && (
        <MfaActionModal
          action={action}
          err={err}
          onSubmit={act}
          onClose={() => setAction(null)}
        />
      )}
    </section>
  );
}
