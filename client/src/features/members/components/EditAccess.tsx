import { useState } from "react";
import { Modal, button, modalActions } from "@/components/ui";
import { setEnvRoles } from "../api";
import type { EnvRoles, Member } from "../schemas";
import { EnvAccess } from "./EnvAccess";
import { alert } from "./styles";

export function EditAccess({
  orgId,
  member,
  slugs,
  onClose,
  onDone,
}: {
  orgId: string;
  member: Member;
  slugs: string[];
  onClose: () => void;
  onDone: () => void;
}) {
  const [env, setEnv] = useState<EnvRoles>(member.env_roles || {});
  const [err, setErr] = useState("");
  return (
    <Modal title={`Environment access · ${member.name}`} onClose={onClose} wide>
      {err && <div className={alert()}>{err}</div>}
      <p className="text-muted" style={{ marginBottom: 14, fontSize: 13.5 }}>
        Applies to every project with an environment of that name. “Same as
        workspace role” means {member.name.split(" ")[0]} keeps their{" "}
        {member.role} access there.
      </p>
      <EnvAccess slugs={slugs} value={env} onChange={setEnv} />
      <div className={modalActions} style={{ marginTop: 14 }}>
        <button className={button()} onClick={onClose}>
          Cancel
        </button>
        <button
          className={button({ variant: "primary" })}
          onClick={async () => {
            try {
              await setEnvRoles(orgId, member.id, env);
              onDone();
            } catch (x) {
              setErr(x.message);
            }
          }}
        >
          Save
        </button>
      </div>
    </Modal>
  );
}
