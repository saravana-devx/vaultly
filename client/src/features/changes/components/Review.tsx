import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { getChange, reviewChange } from "../api";
import {
  reviewFormSchema,
  type ReviewFormInput,
  type ReviewVerb,
} from "../schemas";
import { useAuth } from "@/features/auth";
import {
  Modal,
  EnvTag,
  Rel,
  button,
  cn,
  field,
  hint,
  input,
  modalActions,
  spinner,
} from "@/components/ui";
import { STATUS_LABEL, statusCls } from "./styles";
import { useQuery } from "@tanstack/react-query";

// `.alert` / `.alert.warn` (not in primitives yet)
const alert =
  "mb-4 rounded-lg bg-danger-soft px-3 py-2.5 text-[13.5px] text-danger";

const alertWarn = cn(alert, "bg-warn-soft text-warn");

const preCls =
  "m-0 max-h-[220px] overflow-auto rounded-lg border border-line bg-bg2 px-3 py-2.5 [font:12.5px/1.5_var(--mono)] break-all whitespace-pre-wrap";

const diffLabel = "mb-1.5 [display:block] text-[12px] text-muted";

export function Review({
  pid,
  id,
  onClose,
  onDone,
}: {
  pid: string;
  id: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const { user } = useAuth();
  const { register, handleSubmit, getValues } = useForm<ReviewFormInput>({
    resolver: zodResolver(reviewFormSchema),
    defaultValues: { note: "" },
  });
  const [actionErr, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const { data: c = null, error } = useQuery({
    queryKey: [`/projects/${pid}/changes/${id}`],
    queryFn: () => getChange(pid, id),
  });
  const err = actionErr || error?.message || "";

  const act = async (verb: ReviewVerb) => {
    setErr("");
    setBusy(true);
    try {
      await reviewChange(pid, id, verb, getValues("note"));
      onDone();
    } catch (x) {
      setErr(x.message);
      setBusy(false);
    }
  };
  const mine = c && c.author_id === user?.id;
  return (
    <Modal
      title={
        c
          ? `${c.op === "delete" ? "Delete" : c.base_version ? "Update" : "Create"} ${c.key}`
          : "Change request"
      }
      onClose={onClose}
    >
      {err && <div className={alert}>{err}</div>}
      {!c ? (
        !err && <div className={cn(spinner, "m-5")} />
      ) : (
        <form onSubmit={handleSubmit(() => act("approve"))}>
          <p className="mt-0 text-[13.5px] text-muted">
            <EnvTag slug={c.env} /> <span className="font-mono">{c.path}</span>{" "}
            · proposed by <b>{c.author}</b> <Rel iso={c.created_at} />
            {c.comment && (
              <>
                <br />“{c.comment}”
              </>
            )}
          </p>
          {c.stale && (
            <div className={alertWarn}>
              This secret changed after the request was opened (now version{" "}
              {c.current_version}, request was based on{" "}
              {c.base_version || "nothing"}). It can't be applied. Ask the
              author to open a new one.
            </div>
          )}
          <div className="my-[14px] grid grid-cols-[1fr_1fr] gap-3 max-[640px]:grid-cols-[1fr]">
            <div>
              <label className={diffLabel}>
                Current{c.base_version ? ` · v${c.current_version}` : ""}
              </label>
              <pre
                className={cn(
                  preCls,
                  c.current == null
                    ? "text-muted italic"
                    : "border-danger-soft",
                )}
              >
                {c.current ?? "Does not exist yet"}
              </pre>
            </div>
            <div>
              <label className={diffLabel}>Proposed</label>
              <pre
                className={cn(
                  preCls,
                  c.op === "delete"
                    ? "text-muted italic"
                    : "border-accent bg-accent-soft",
                )}
              >
                {c.op === "delete" ? "Deleted" : c.proposed}
              </pre>
            </div>
          </div>
          {c.status !== "pending" ? (
            <p className="text-[13.5px] text-muted">
              <span className={statusCls(c.status)}>
                {STATUS_LABEL[c.status]}
              </span>
              {c.reviewer && (
                <>
                  {" "}
                  by <b>{c.reviewer}</b>
                </>
              )}{" "}
              <Rel iso={c.decided_at} />
              {c.note && (
                <>
                  <br />“{c.note}”
                </>
              )}
            </p>
          ) : mine ? (
            <div className={modalActions}>
              <span className="flex-1 text-[13px] text-muted">
                Someone else has to review your change.
              </span>
              <button type="button" className={button()} onClick={onClose}>
                Close
              </button>
              <button
                type="button"
                className={button({ variant: "danger" })}
                disabled={busy}
                onClick={() => act("cancel")}
              >
                Cancel request
              </button>
            </div>
          ) : (
            <>
              <div className={field}>
                <label>
                  Note
                  <span className={hint}>Optional, shown to the author</span>
                </label>
                <input
                  className={input()}
                  maxLength={500}
                  {...register("note")}
                />
              </div>
              <div className={modalActions}>
                <button type="button" className={button()} onClick={onClose}>
                  Close
                </button>
                <button
                  type="button"
                  className={button({ variant: "danger" })}
                  disabled={busy}
                  onClick={() => act("reject")}
                >
                  Reject
                </button>
                <button
                  className={button({ variant: "primary" })}
                  disabled={busy || c.stale}
                >
                  Approve and apply
                </button>
              </div>
            </>
          )}
        </form>
      )}
    </Modal>
  );
}
