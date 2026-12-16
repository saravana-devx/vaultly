import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  EmptyRow,
  Icon,
  Rel,
  RowMenu,
  TableFoot,
  ask,
  badge,
  button,
  plural,
  scrollX,
  table,
  tableCell,
  tableHead,
  tableRow,
  toast,
} from "@/components/ui";
import { queryClient } from "@/lib/query";
import { passkeysSupported } from "@/lib/webauthn";
import {
  getMfaStatus,
  listPasskeys,
  mfaKey,
  passkeysKey,
  regeneratePasskeyRecoveryCodes,
  removePasskey,
} from "../api";
import { AddPasskeyModal } from "./AddPasskeyModal";
import { RecoveryCodesModal } from "./RecoveryCodesModal";
import { alert, sect, section } from "./styles";

const cellMain = "font-medium leading-[1.35] text-ink";

const day = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export function Passkeys() {
  const [adding, setAdding] = useState(false);
  const [codes, setCodes] = useState<string[] | null>(null);
  const { data: list = null } = useQuery({
    queryKey: passkeysKey,
    queryFn: listPasskeys,
  });
  const { data: mfa = null } = useQuery({
    queryKey: mfaKey,
    queryFn: getMfaStatus,
  });
  const reload = () => {
    queryClient.invalidateQueries({ queryKey: passkeysKey });
    queryClient.invalidateQueries({ queryKey: mfaKey });
  };
  const supported = passkeysSupported();
  const count = list?.length ?? 0;
  const codesLeft = mfa?.recovery_codes_left ?? 0;

  return (
    <section className={section}>
      <div className={sect}>
        <div>
          <h2>Passkeys</h2>
          <small>
            Confirm sign-in and sensitive actions (reveal, export, delete) with
            your fingerprint, face, device PIN or a security key.
          </small>
        </div>
        <div className="flex gap-2">
          {count > 0 && !mfa?.enabled && (
            <button
              className={button()}
              onClick={async () => {
                try {
                  setCodes(await regeneratePasskeyRecoveryCodes());
                  reload();
                } catch (x) {
                  toast.error(x.message);
                }
              }}
            >
              New recovery codes
            </button>
          )}
          <button
            className={button({ variant: count ? undefined : "primary" })}
            disabled={!supported}
            title={
              supported ? undefined : "This browser does not support passkeys"
            }
            onClick={() => setAdding(true)}
          >
            <Icon name="plus" size={15} /> Add passkey
          </button>
        </div>
      </div>

      {!supported && (
        <div className={alert(true)}>
          This browser does not support passkeys. Try a current Chrome, Safari,
          Edge or Firefox.
        </div>
      )}
      {count > 0 && codesLeft <= 3 && (
        <div className={alert(true)}>
          {codesLeft === 0
            ? "You have no recovery codes left. Create new ones, or you could be locked out if you lose your passkeys."
            : `Only ${plural(codesLeft, "recovery code")} left. Create new ones.`}
        </div>
      )}
      {list && count === 0 && codesLeft > 0 && !mfa?.enabled && (
        <div className={alert(true)}>
          Two-factor sign-in is running on recovery codes only. Add a passkey.
        </div>
      )}

      <div className={scrollX()}>
        <table className={table()}>
          <thead>
            <tr>
              <th className={tableHead()}>Name</th>
              <th className={tableHead()}>Added</th>
              <th className={tableHead()}>Last used</th>
              <th className={tableHead()} style={{ width: 56 }} />
            </tr>
          </thead>
          <tbody>
            {(list || []).map((p) => (
              <tr key={p.id} className={tableRow()}>
                <td className={tableCell({ className: cellMain })}>
                  {p.name}{" "}
                  {p.synced && (
                    <span
                      className={badge({ tone: "info" })}
                      title="Backed up to a cloud keychain, so it works on your other devices"
                    >
                      Synced
                    </span>
                  )}
                </td>
                <td className={tableCell({ className: "text-muted" })}>
                  {day(p.created_at)}
                </td>
                <td className={tableCell({ className: "text-muted" })}>
                  <Rel iso={p.last_used_at} />
                </td>
                <td className={tableCell()}>
                  <RowMenu
                    items={[
                      {
                        label: "Remove passkey",
                        icon: "trash",
                        danger: true,
                        run: async () => {
                          const last = count === 1;
                          const ok = await ask(
                            last
                              ? `Remove ${p.name}? It is your only passkey: sign-in will then need an authenticator-app or recovery code.`
                              : `Remove ${p.name}? It will no longer work for Vaultly.`,
                            { confirm: "Remove", danger: true },
                          );
                          if (!ok) return;
                          try {
                            await removePasskey(p.id);
                          } catch (x) {
                            toast.error(x.message);
                          }
                          reload();
                        },
                      },
                    ]}
                  />
                </td>
              </tr>
            ))}
            {list && !count && (
              <EmptyRow
                cols={4}
                icon="key2"
                title="No passkeys"
                hint="Add one to sign in with your fingerprint, face or a security key."
              />
            )}
          </tbody>
        </table>
        <TableFoot>
          {plural(count, "passkey")}
          {count > 0 && ` · ${plural(codesLeft, "recovery code")} left`}
        </TableFoot>
      </div>

      {adding && (
        <AddPasskeyModal
          onClose={() => setAdding(false)}
          onAdded={(r) => {
            setAdding(false);
            if (r.recovery_codes?.length) setCodes(r.recovery_codes);
            reload();
          }}
        />
      )}
      {codes && (
        <RecoveryCodesModal codes={codes} onClose={() => setCodes(null)} />
      )}
    </section>
  );
}
