import { Icon, Modal, button, copy, modalActions } from "@/components/ui";
import { alert } from "./styles";

export function RecoveryCodesModal({
  codes,
  onClose,
}: {
  codes: string[];
  onClose: () => void;
}) {
  return (
    <Modal title="Save your recovery codes" onClose={onClose}>
      <div className={alert(true)}>
        If you lose your phone or passkey device, these codes are the only way
        back in. Each works once. They won’t be shown again.
      </div>
      <ol className="m-[14px_0] columns-2 gap-6 pl-[22px] font-mono text-[14px] [&_li]:py-[3px]">
        {codes.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ol>
      <div className={modalActions}>
        <button
          className={button()}
          onClick={() => copy(codes.join("\n"), "Recovery codes copied")}
        >
          <Icon name="copy" size={15} /> Copy
        </button>
        <button
          className={button()}
          onClick={() => {
            const a = document.createElement("a");
            a.href = URL.createObjectURL(
              new Blob([codes.join("\n") + "\n"], { type: "text/plain" }),
            );
            a.download = "vaultly-recovery-codes.txt";
            a.click();
          }}
        >
          <Icon name="download" size={15} /> Download
        </button>
        <button className={button({ variant: "primary" })} onClick={onClose}>
          I saved them
        </button>
      </div>
    </Modal>
  );
}
