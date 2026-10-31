import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import {
  Expiry,
  Icon,
  ask,
  EmptyRow,
  Rel,
  RowMenu,
  TableFoot,
  plural,
  button,
  scrollX,
  table,
  tableCell,
  tableHead,
  tableRow,
} from "@/components/ui";
import {
  createPersonalToken,
  listPersonalTokens,
  personalTokensKey,
  revokePersonalToken,
} from "../api";
import { personalTokenFormSchema, type PersonalTokenForm } from "../schemas";
import { sect, section } from "./styles";
import { CreatedTokenModal, NewTokenModal } from "./TokenModals";

const cellMain = "font-medium leading-[1.35] text-ink";

export function PersonalTokens() {
  const [open, setOpen] = useState(false);
  const [created, setCreated] = useState<string | null>(null);
  const form = useForm<PersonalTokenForm>({
    resolver: zodResolver(personalTokenFormSchema),
    defaultValues: { name: "", expire_days: "90" },
  });
  const [err, setErr] = useState("");
  const { data: list = null, refetch: load } = useQuery({
    queryKey: personalTokensKey,
    queryFn: listPersonalTokens,
  });
  return (
    <section className={section}>
      <div className={sect}>
        <div>
          <h2>Personal access tokens</h2>
          <small>
            Call the API as yourself, with your roles and environment access.
            Use them for scripts and local tooling.
          </small>
        </div>
        <button
          className={button()}
          onClick={() => {
            setErr("");
            setOpen(true);
          }}
        >
          <Icon name="plus" size={15} /> New token
        </button>
      </div>
      <div className={scrollX()}>
        <table className={table()}>
          <thead>
            <tr>
              <th className={tableHead()}>Name</th>
              <th className={tableHead()}>Token</th>
              <th className={tableHead()}>Expires</th>
              <th className={tableHead()}>Last used</th>
              <th className={tableHead()} style={{ width: 56 }} />
            </tr>
          </thead>
          <tbody>
            {(list || []).map((t) => (
              <tr key={t.id} className={tableRow()}>
                <td className={tableCell({ className: cellMain })}>{t.name}</td>
                <td
                  className={tableCell({ className: "font-mono text-muted" })}
                  style={{ fontSize: 12.5 }}
                >
                  {t.prefix}…
                </td>
                <td className={tableCell()}>
                  <Expiry iso={t.expires_at} />
                </td>
                <td className={tableCell({ className: "text-muted" })}>
                  <Rel iso={t.last_used_at} />
                </td>
                <td className={tableCell()}>
                  <RowMenu
                    items={[
                      {
                        label: "Revoke token",
                        icon: "trash",
                        danger: true,
                        run: async () => {
                          if (
                            await ask(`Revoke ${t.name}?`, {
                              confirm: "Revoke",
                              danger: true,
                            })
                          ) {
                            await revokePersonalToken(t.id);
                            load();
                          }
                        },
                      },
                    ]}
                  />
                </td>
              </tr>
            ))}
            {list && !list.length && (
              <EmptyRow
                cols={5}
                icon="key2"
                title="No personal tokens"
                hint="Create one to call the API from scripts as yourself."
              />
            )}
          </tbody>
        </table>
        <TableFoot>{plural((list || []).length, "token")}</TableFoot>
      </div>
      {open && (
        <NewTokenModal
          form={form}
          err={err}
          onSubmit={async ({ name, expire_days }) => {
            try {
              const token = await createPersonalToken({
                name,
                expire_days: +expire_days,
              });
              setOpen(false);
              setCreated(token);
              load();
            } catch (x) {
              setErr(x.message);
            }
          }}
          onClose={() => setOpen(false)}
        />
      )}
      {created && (
        <CreatedTokenModal token={created} onClose={() => setCreated(null)} />
      )}
    </section>
  );
}
