import { Modal, button, copy, modalActions, tokenbox } from "@/components/ui";
import type { SentInvite } from "../schemas";

export function InviteLinkModal({
  invite,
  onClose,
}: {
  invite: SentInvite;
  onClose: () => void;
}) {
  return (
    <Modal title="Invitation sent" onClose={onClose}>
      <p style={{ marginBottom: 12 }}>
        We emailed <b>{invite.email}</b>. You can also share the link directly —
        it works once, for that email address, for 7 days.
      </p>
      <div className={tokenbox}>{invite.link}</div>
      <div className={modalActions}>
        <button
          className={button()}
          onClick={async () => copy(invite.link, "Link copied")}
        >
          Copy link
        </button>
        <button className={button({ variant: "primary" })} onClick={onClose}>
          Done
        </button>
      </div>
    </Modal>
  );
}
