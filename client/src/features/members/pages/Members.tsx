import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "@/features/auth";
import {
  Icon,
  toast,
  button,
  input,
  pageHead,
  scrollX,
  table,
  tableHead,
  TableFoot,
  plural,
} from "@/components/ui";
import { listEnvSlugs, listInvites, listMembers } from "../api";
import type { Member, SentInvite } from "../schemas";
import { EditAccess } from "../components/EditAccess";
import { Invite } from "../components/InviteMember";
import { InviteLinkModal } from "../components/InviteLinkModal";
import { MemberRow } from "../components/MemberRow";
import { PendingInvites } from "../components/PendingInvites";

export default function Members() {
  const { orgId, org, user, reloadOrgs } = useAuth();
  const [params, setParams] = useSearchParams();
  const [inviting, setInviting] = useState(params.get("invite") === "1");
  const [editing, setEditing] = useState<Member | null>(null);
  const [link, setLink] = useState<SentInvite | null>(null);
  const [q, setQ] = useState("");
  const admin = org?.role === "admin";
  const members = useQuery({
    queryKey: [`/orgs/${orgId}/members`],
    queryFn: () => listMembers(orgId!),
  });
  const envSlugs = useQuery({
    queryKey: [`/orgs/${orgId}/env-slugs`],
    queryFn: () => listEnvSlugs(orgId!),
  });
  // only admins can see pending invites
  const pending = useQuery({
    queryKey: [`/orgs/${orgId}/invites`],
    queryFn: () => listInvites(orgId!),
    enabled: admin,
  });
  const list = members.data ?? [];
  const slugs = envSlugs.data ?? [];
  const invites = pending.data ?? [];
  const load = () => {
    members.refetch();
    envSlugs.refetch();
    if (admin) pending.refetch();
  };
  const act = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      load();
    } catch (x) {
      toast.error(x.message);
    }
  };

  return (
    <>
      <div className={pageHead}>
        <div>
          <h1>Members</h1>
          <p>
            Admins manage everything. Developers read and write secrets. Viewers
            are read-only. Limit anyone to specific environments.
          </p>
        </div>
        {admin && (
          <button
            className={button({ variant: "primary" })}
            onClick={() => setInviting(true)}
          >
            <Icon name="plus" size={15} /> Invite member
          </button>
        )}
      </div>
      {list.length > 5 && (
        <div className="flex flex-wrap gap-2 pb-[14px]">
          <div className="relative [&>svg]:pointer-events-none [&>svg]:absolute [&>svg]:top-2 [&>svg]:left-[10px] [&>svg]:text-muted">
            <Icon name="search" size={15} />
            <input
              className={input({
                className: "h-8 w-auto min-w-[150px] pl-8 text-[13.5px]",
              })}
              placeholder="Search members"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
        </div>
      )}
      <div className={scrollX()}>
        <table className={table()}>
          <thead>
            <tr>
              <th className={tableHead()}>Member</th>
              <th className={tableHead()} style={{ width: 170 }}>
                Role
              </th>
              <th className={tableHead()}>Environment access</th>
              <th className={tableHead()} style={{ width: 130 }}>
                Joined
              </th>
              <th className={tableHead()} style={{ width: 56 }} />
            </tr>
          </thead>
          <tbody>
            {list
              .filter(
                (m) =>
                  !q.trim() ||
                  `${m.name} ${m.email} ${m.role}`
                    .toLowerCase()
                    .includes(q.trim().toLowerCase()),
              )
              .map((m) => (
                <MemberRow
                  key={m.id}
                  member={m}
                  admin={admin}
                  self={m.id === user?.id}
                  orgId={orgId!}
                  act={act}
                  onEdit={() => setEditing(m)}
                  onLeft={reloadOrgs}
                />
              ))}
          </tbody>
        </table>
        <TableFoot>{plural(list.length, "member")}</TableFoot>
      </div>

      {admin && invites.length > 0 && (
        <PendingInvites orgId={orgId!} invites={invites} act={act} />
      )}

      {inviting && (
        <Invite
          orgId={orgId!}
          slugs={slugs}
          onClose={() => {
            setInviting(false);
            params.delete("invite");
            setParams(params, { replace: true });
          }}
          onDone={(r) => {
            setInviting(false);
            setLink(r);
            load();
          }}
        />
      )}
      {editing && (
        <EditAccess
          orgId={orgId!}
          member={editing}
          slugs={slugs}
          onClose={() => setEditing(null)}
          onDone={() => {
            setEditing(null);
            load();
          }}
        />
      )}
      {link && <InviteLinkModal invite={link} onClose={() => setLink(null)} />}
    </>
  );
}
