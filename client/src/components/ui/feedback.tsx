import { useEffect, useRef, useState } from "react";

type ToastType = "success" | "error" | "info";
interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
}
interface AskRequest {
  message: string;
  title?: string;
  confirm?: string;
  danger?: boolean;
  resolve: (v: boolean) => void;
}
import { Icon, Modal } from "./ui";
import { button, cn, modalActions } from "./primitives";

const TOAST_EVENT = "vaultly:toast";
const ASK_EVENT = "vaultly:ask";

const emit = (type: ToastType, message: string) =>
  window.dispatchEvent(
    new CustomEvent(TOAST_EVENT, { detail: { type, message } }),
  );

// toast('Saved') shows a success toast; toast.error('...') and toast.info('...') pick the style.
export const toast = Object.assign(
  (message: string) => emit("success", message),
  {
    success: (message: string) => emit("success", message),
    error: (message: string) => emit("error", message),
    info: (message: string) => emit("info", message),
  },
);

// const ok = await ask('Delete this secret?', { confirm: 'Delete', danger: true })
export const ask = (
  message: string,
  opts: { title?: string; confirm?: string; danger?: boolean } = {},
) =>
  new Promise<boolean>((resolve) =>
    window.dispatchEvent(
      new CustomEvent(ASK_EVENT, { detail: { message, resolve, ...opts } }),
    ),
  );

let nextId = 1;
const LIFETIME: Record<string, number> = {
  success: 3500,
  info: 4500,
  error: 7000,
};

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = (id: number) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setItems((list) => list.filter((t) => t.id !== id));
  };
  const arm = (id: number, type: ToastType) =>
    timers.current.set(
      id,
      setTimeout(() => dismiss(id), LIFETIME[type] || 4000),
    );

  useEffect(() => {
    const onToast = (e: Event) => {
      const { type, message } = (
        e as CustomEvent<{ type: ToastType; message: string }>
      ).detail;
      if (!message) return;
      const id = nextId++;
      setItems((list) =>
        [
          ...list.filter((t) => t.message !== message || t.type !== type),
          { id, type, message },
        ].slice(-4),
      );
      arm(id, type);
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, []);

  return (
    <div
      className="pointer-events-none fixed right-5 bottom-0 z-[90] grid w-[min(380px,calc(100vw-32px))] gap-[10px]"
      role="region"
      aria-label="Notifications"
    >
      {items.map((t) => (
        <div
          key={t.id}
          className={cn(
            "pointer-events-auto grid animate-[toast-in_0.18s_ease-out] grid-cols-[22px_1fr_22px] [align-items:start] gap-[10px] rounded-[10px] border border-line2 bg-surface py-3 pr-3 pl-[14px] text-[13.5px] leading-[1.4] [box-shadow:0_14px_40px_rgba(0,0,0,0.5)]",
            t.type === "error" && "border-[rgba(251,113,133,0.45)]",
          )}
          role={t.type === "error" ? "alert" : "status"}
          onMouseEnter={() => clearTimeout(timers.current.get(t.id))}
          onMouseLeave={() => arm(t.id, t.type)}
        >
          <span
            className={cn(
              "mt-px grid size-[22px] place-items-center rounded-full bg-accent-soft text-accent",
              t.type === "error" && "bg-danger-soft text-danger",
              t.type === "info" && "bg-info-soft text-info",
            )}
          >
            <Icon
              name={t.type === "error" ? "alert" : "check"}
              size={14}
              stroke={2.4}
            />
          </span>
          <span className="pt-[2px] [word-break:break-word] text-ink">
            {t.message}
          </span>
          <button
            className="grid size-[22px] cursor-pointer place-items-center rounded-[6px] border-0 bg-transparent text-muted hover:bg-hover hover:text-ink"
            aria-label="Dismiss"
            onClick={() => dismiss(t.id)}
          >
            <Icon name="x" size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

export function ConfirmHost() {
  const [req, setReq] = useState<AskRequest | null>(null);
  useEffect(() => {
    const onAsk = (e: Event) => setReq((e as CustomEvent<AskRequest>).detail);
    window.addEventListener(ASK_EVENT, onAsk);
    return () => window.removeEventListener(ASK_EVENT, onAsk);
  }, []);
  if (!req) return null;
  const close = (value: boolean) => {
    req.resolve(value);
    setReq(null);
  };
  return (
    <Modal title={req.title || "Are you sure?"} onClose={() => close(false)}>
      {/* rendered outside the app shell, so the controls use the site look */}
      <p className="mt-0 mb-[18px] leading-[1.55] text-ink2">{req.message}</p>
      <div className={modalActions}>
        <button
          className={button({ context: "site" })}
          onClick={() => close(false)}
        >
          Cancel
        </button>
        <button
          className={button({
            context: "site",
            variant: req.danger ? "solidDanger" : "primary",
          })}
          autoFocus
          onClick={() => close(true)}
        >
          {req.confirm || "Confirm"}
        </button>
      </div>
    </Modal>
  );
}
