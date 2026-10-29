import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { importSecrets } from "../api";
import { importFormSchema, type ImportFormInput } from "../schemas";
import {
  Modal,
  toast,
  button,
  field,
  input,
  modalActions,
} from "@/components/ui";
import { alert } from "./styles";

export function ImportModal({
  pid,
  env,
  path,
  onClose,
  onDone,
}: {
  pid: string;
  env: string;
  path: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const { register, handleSubmit } = useForm<ImportFormInput>({
    resolver: zodResolver(importFormSchema),
    defaultValues: { content: "" },
  });
  const [err, setErr] = useState("");
  return (
    <Modal title={`Import .env into ${env} ${path}`} onClose={onClose}>
      <form
        onSubmit={handleSubmit(async ({ content }) => {
          try {
            const r = await importSecrets(pid, env, path, content);
            toast(`${r.created} created, ${r.updated} updated`);
            onDone();
          } catch (x) {
            setErr(x.message);
          }
        })}
      >
        {err && <div className={alert}>{err}</div>}
        <div className={field}>
          <textarea
            className={input({ kind: "textarea", className: "min-h-[220px]" })}
            autoFocus
            required
            {...register("content")}
            placeholder={'DATABASE_URL=postgres://...\nAPI_KEY="abc123"'}
            spellCheck={false}
          />
        </div>
        <div className={modalActions}>
          <button type="button" className={button()} onClick={onClose}>
            Cancel
          </button>
          <button className={button({ variant: "primary" })}>Import</button>
        </div>
      </form>
    </Modal>
  );
}
