import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import {
  Expiry,
  Modal,
  Icon,
  copy,
  ask,
  bar,
  button,
  cn,
  modalActions,
  scrollX,
  table,
  tableCell,
  tableHead,
  tableRow,
  tokenbox,
  EnvTag,
  StateDot,
  Rel,
  RowMenu,
  TableFoot,
  EmptyRow,
  plural,
} from "@/components/ui";
import { createToken, listTokens, revokeToken } from "../api";
import { tokenFormSchema, type Project, type TokenFormInput } from "../schemas";
import { alertWarn, cMain, cSub } from "./styles";
import { TokenModal } from "./TokenModal";

export function Tokens({ project }: { project: Project }) {
  const pid = project.id;
  const [open, setOpen] = useState(false);
  const [created, setCreated] = useState<string | null>(null);
  // lives here, not in the modal, so the values stay when the dialog is closed and reopened
  const form = useForm<TokenFormInput>({
    resolver: zodResolver(tokenFormSchema),
    defaultValues: {
      name: "",
      env: project.environments[0]?.slug,
      path: "/",
      can_write: false,
      expire_days: 90,
      ips: "",
    },
  });
  const [err, setErr] = useState("");
  const { data: list = [], refetch: load } = useQuery({
    queryKey: [`/projects/${pid}/tokens`],
    queryFn: () => listTokens(pid),
  });
  return (
    <>
      <div className={cn(bar, "pt-[18px]")}>
        <div className="flex-1 text-muted">
          Machine credentials for CI/CD and runtime. Each token is scoped to one
          environment and path.
        </div>
        <button
          className={button({ variant: "primary" })}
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
              <th className={tableHead()}>Scope</th>
              <th className={tableHead()}>Access</th>
              <th className={tableHead()}>Allowed IPs</th>
              <th className={tableHead()}>Expires</th>
              <th className={tableHead()}>Last used</th>
              <th className={tableHead()} style={{ width: 56 }} />
            </tr>
          </thead>
          <tbody>
            {list.map((t) => (
              <tr key={t.id} className={tableRow()}>
                <td className={tableCell()}>
                  <div className={cMain}>{t.name}</div>
                  <div className={cn(cSub, "font-mono")}>{t.prefix}…</div>
                </td>
                <td className={tableCell()}>
                  <div className="flex items-center gap-2">
                    <EnvTag slug={t.env} />
                    <span className="font-mono text-[12.5px] text-muted">
                      {t.path}
                    </span>
                  </div>
                </td>
                <td className={tableCell()}>
                  <StateDot tone={t.can_write ? "warn" : "ok"}>
                    {t.can_write ? "Read & write" : "Read only"}
                  </StateDot>
                </td>
                <td
                  className={tableCell({ className: "text-muted" })}
                  title={(t.allowed_cidrs || []).join(", ")}
                >
                  {(t.allowed_cidrs || []).length
                    ? plural((t.allowed_cidrs || []).length, "range")
                    : "Any IP"}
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
                            await revokeToken(pid, t.id);
                            load();
                          }
                        },
                      },
                    ]}
                  />
                </td>
              </tr>
            ))}
            {!list.length && (
              <EmptyRow
                cols={7}
                icon="key2"
                title="No service tokens"
                hint="Create one so CI or an app can fetch secrets."
              />
            )}
          </tbody>
        </table>
        <TableFoot>{plural(list.length, "token")}</TableFoot>
      </div>
      {open && (
        <TokenModal
          project={project}
          form={form}
          err={err}
          onClose={() => setOpen(false)}
          onSubmit={async (f) => {
            try {
              const token = await createToken(pid, {
                name: f.name,
                env: f.env,
                path: f.path,
                can_write: f.can_write,
                expire_days: +f.expire_days,
                allowed_cidrs: f.ips.split(/[\s,]+/).filter(Boolean),
              });
              setOpen(false);
              setCreated(token);
              load();
            } catch (x) {
              setErr(x.message);
            }
          }}
        />
      )}
      {created && (
        <Modal title="Token created" onClose={() => setCreated(null)}>
          <div className={alertWarn}>
            Copy this token now — it won't be shown again.
          </div>
          <div className={tokenbox}>{created}</div>
          <p className="font-mono text-[12.5px] text-muted">
            export VAULTLY_TOKEN={created.slice(0, 12)}…<br />
            vaultly run -- ./your-app
          </p>
          <div className={modalActions}>
            <button
              className={button()}
              onClick={async () => copy(created, "Copied")}
            >
              Copy
            </button>
            <button
              className={button({ variant: "primary" })}
              onClick={() => setCreated(null)}
            >
              Done
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
