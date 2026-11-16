import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Modal,
  button,
  check,
  checks,
  field,
  input,
  modalActions,
} from "@/components/ui";
import { createWebhook } from "../api";
import { webhookFormSchema, type WebhookFormInput } from "../schemas";
import { alert } from "./styles";

const EVENT_GROUPS = [
  ["*", "Everything"],
  ["secret.*", "Secret changes and reads"],
  ["secret.expired", "Secret expired"],
  ["token.*", "Service token events"],
  ["change.*", "Change requests"],
  ["dynamic.*", "Dynamic credentials"],
  ["integration.*", "Integration syncs"],
  ["webhook.*", "Webhook changes"],
];

export function AddWebhook({
  pid,
  onClose,
  onDone,
}: {
  pid: string;
  onClose: (...args: any[]) => void;
  onDone: (secret: string) => void;
}) {
  const { register, handleSubmit } = useForm<WebhookFormInput>({
    resolver: zodResolver(webhookFormSchema),
    defaultValues: { name: "", url: "" },
  });
  const [events, setEvents] = useState<string[]>(["*"]);
  const [err, setErr] = useState("");
  const toggle = (e: any) =>
    setEvents((cur) =>
      e === "*"
        ? ["*"]
        : cur.includes(e)
          ? cur.filter((x) => x !== e)
          : [...cur.filter((x) => x !== "*"), e],
    );
  return (
    <Modal title="Add webhook" onClose={onClose}>
      <form
        onSubmit={handleSubmit(async (values) => {
          try {
            onDone(
              await createWebhook(pid, values, events.length ? events : ["*"]),
            );
          } catch (x) {
            setErr(x.message);
          }
        })}
      >
        {err && <div className={alert()}>{err}</div>}
        <div className={field}>
          <label>Name</label>
          <input
            className={input()}
            required
            autoFocus
            {...register("name")}
            placeholder="Slack relay"
          />
        </div>
        <div className={field}>
          <label>Endpoint URL</label>
          <input
            className={input({ className: "font-mono" })}
            required
            {...register("url")}
            placeholder="https://example.com/hooks/vaultly"
          />
        </div>
        <div className={field}>
          <label>Events</label>
          <div className={checks}>
            {EVENT_GROUPS.map(([e, label]) => (
              <label className={check} key={e}>
                <input
                  type="checkbox"
                  checked={events.includes(e)}
                  onChange={() => toggle(e)}
                />{" "}
                <span>
                  <span className="font-mono" style={{ fontSize: 12.5 }}>
                    {e}
                  </span>{" "}
                  <span className="text-muted">{label}</span>
                </span>
              </label>
            ))}
          </div>
        </div>
        <div className={modalActions}>
          <button type="button" className={button()} onClick={onClose}>
            Cancel
          </button>
          <button className={button({ variant: "primary" })}>
            Create webhook
          </button>
        </div>
      </form>
    </Modal>
  );
}
