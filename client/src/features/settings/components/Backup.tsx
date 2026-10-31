import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Icon,
  toast,
  button,
  cn,
  field,
  h3,
  hint,
  input,
} from "@/components/ui";
import { refreshProjects } from "@/features/projects";
import { downloadBackup, restoreBackup } from "../api";
import { backupSchema, type BackupInput, type RestoreResult } from "../schemas";
import { alert, sect, section } from "./styles";

export function Backup({ orgId, orgName }: { orgId: string; orgName: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState<RestoreResult | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const create = useForm<BackupInput>({
    resolver: zodResolver(backupSchema),
    defaultValues: { passphrase: "" },
  });
  const restoreForm = useForm<BackupInput>({
    resolver: zodResolver(backupSchema),
    defaultValues: { passphrase: "" },
  });

  const download = create.handleSubmit(async ({ passphrase }) => {
    setErr("");
    setBusy(true);
    try {
      const blob = await downloadBackup(orgId, passphrase);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `vaultly-backup-${new Date().toISOString().slice(0, 10)}.vbk`;
      a.click();
      create.reset();
      toast("Encrypted backup downloaded");
    } catch (x) {
      setErr(x.message);
    }
    setBusy(false);
  });
  const restore = restoreForm.handleSubmit(async ({ passphrase }) => {
    setErr("");
    setResult(null);
    const chosen = file.current!.files![0];
    setBusy(true);
    try {
      setResult(await restoreBackup(orgId, chosen, passphrase));
      restoreForm.reset();
      file.current!.value = "";
      setFileName("");
      refreshProjects();
    } catch (x) {
      setErr(x.message);
    }
    setBusy(false);
  });
  return (
    <section className={section}>
      <div className={sect}>
        <div>
          <h2>Backup &amp; restore</h2>
          <small>{orgName}</small>
        </div>
      </div>
      {err && <div className={alert()}>{err}</div>}
      <div className="grid grid-cols-[1fr_1fr] gap-14 max-[960px]:grid-cols-[1fr] max-[960px]:gap-7">
        <form onSubmit={download}>
          <h3 className={cn(h3, "tracking-[-0.015em]")}>Create a backup</h3>
          <p
            className="text-muted"
            style={{ fontSize: 13.5, margin: "4px 0 14px" }}
          >
            Every project, environment, secret and version as ciphertext, sealed
            again with your passphrase. Tokens, webhooks and integration
            credentials are not included.
          </p>
          <div className={field}>
            <label>
              Passphrase
              <span className={hint}>
                12+ characters — you’ll need it to restore
              </span>
            </label>
            <input
              className={input()}
              {...create.register("passphrase")}
              type="password"
              minLength={12}
              required
              autoComplete="new-password"
            />
          </div>
          <button className={button()} disabled={busy}>
            <Icon name="download" size={15} /> Download encrypted backup
          </button>
        </form>
        <form onSubmit={restore}>
          <h3 className={cn(h3, "tracking-[-0.015em]")}>
            Restore from a backup
          </h3>
          <p
            className="text-muted"
            style={{ fontSize: 13.5, margin: "4px 0 14px" }}
          >
            Projects keep their original IDs and are never overwritten.
            Restoring needs the same root key the backup was made with: the
            OpenBao data, or MASTER_KEY in local mode.
          </p>
          <div className={field}>
            <label>Backup file</label>
            {/* justify-start! wins over the field's label style */}
            <label className="relative flex min-h-[42px] cursor-pointer items-center justify-start! gap-3 rounded-[9px] border border-dashed border-line2 px-[6px] py-[5px] [transition:border-color_.12s] focus-within:border-accent hover:border-accent">
              <input
                className="absolute inset-0 w-full cursor-pointer opacity-0"
                type="file"
                accept=".vbk"
                required
                ref={file}
                onChange={(e) => setFileName(e.target.files?.[0]?.name || "")}
              />
              <span
                className={button({
                  size: "sm",
                  className: "pointer-events-none",
                })}
              >
                <Icon name="upload" size={14} /> Choose file
              </span>
              <span
                className={cn(
                  "min-w-0 truncate text-[13.5px]",
                  !fileName && "text-muted",
                )}
              >
                {fileName || "No file chosen (.vbk)"}
              </span>
            </label>
          </div>
          <div className={field}>
            <label>Passphrase</label>
            <input
              className={input()}
              {...restoreForm.register("passphrase")}
              type="password"
              required
              autoComplete="off"
            />
          </div>
          <button className={button()} disabled={busy}>
            <Icon name="upload" size={15} /> Restore
          </button>
        </form>
      </div>
      {result && (
        <div className={alert(true)} style={{ marginTop: 18 }}>
          Restored {result.restored} project{result.restored === 1 ? "" : "s"} (
          {result.secrets} secrets).
          {result.skipped?.map((s) => (
            <div key={s.project}>
              Skipped <b>{s.project}</b>: {s.reason}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
