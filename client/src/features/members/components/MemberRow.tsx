import {
  Avatar,
  EnvTag,
  Rel,
  RowMenu,
  ask,
  cap,
  cn,
  tableCell,
  tableRow,
} from "@/components/ui";
import { removeMember, updateMemberRole } from "../api";
import type { Member } from "../schemas";

const cellMain = "font-medium leading-[1.35] text-ink";

const cellSub = "mt-[2px] text-[12.5px] leading-[1.4] text-muted";

export function MemberRow({
  member: m,
  admin,
  self,
  orgId,
  act,
  onEdit,
  onLeft,
}: {
  member: Member;
  admin: boolean;
  self: boolean;
  orgId: string;
  act: (fn: () => Promise<unknown>) => Promise<void>;
  onEdit: () => void;
  onLeft: () => void;
}) {
  const overrides = Object.entries(m.env_roles || {});
  return (
    <tr className={tableRow()}>
      <td className={tableCell()}>
        <div className="flex items-center gap-[9px]">
          <Avatar name={m.name} size={34} />
          <div>
            <div className={cellMain}>
              {m.name}
              {self && (
                <span className="ml-2 rounded-[4px] bg-hover px-1.5 align-[1px] text-[11px] font-medium text-muted">
                  You
                </span>
              )}
            </div>
            <div className={cellSub}>{m.email}</div>
          </div>
        </div>
      </td>
      <td className={tableCell()}>
        {admin ? (
          <select
            className="-ml-2 cursor-pointer appearance-none rounded-[7px] border border-transparent bg-transparent bg-[url(data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20width=%2712%27%20height=%2712%27%20viewBox=%270%200%2024%2024%27%20fill=%27none%27%20stroke=%27%2385858d%27%20stroke-width=%272.5%27%3E%3Cpath%20d=%27M6%209l6%206%206-6%27/%3E%3C/svg%3E)] bg-[position:right_6px_center] bg-no-repeat py-[5px] pr-6 pl-2 text-ink [font:inherit] hover:border-line2 hover:bg-hover"
            value={m.role}
            aria-label={`Role for ${m.name}`}
            onChange={(e) =>
              act(() => updateMemberRole(orgId, m.id, e.target.value))
            }
          >
            <option value="admin">Admin</option>
            <option value="developer">Developer</option>
            <option value="viewer">Viewer</option>
          </select>
        ) : (
          <span className="capitalize">{m.role}</span>
        )}
      </td>
      <td className={tableCell()}>
        {m.role === "admin" ? (
          <span className="text-muted">All environments</span>
        ) : overrides.length ? (
          <div className="flex flex-wrap gap-x-4 gap-y-1.5">
            {overrides.map(([slug, level]) => (
              <span key={slug} className="inline-flex items-center gap-2">
                <EnvTag slug={slug} />
                <em
                  className={cn(
                    "text-[12.5px] text-muted not-italic",
                    level === "none" && "text-danger",
                    level === "developer" && "text-accent",
                    level === "viewer" && "text-info",
                  )}
                >
                  {level === "none" ? "No access" : cap(level)}
                </em>
              </span>
            ))}
          </div>
        ) : (
          <span className="text-muted">Same as role</span>
        )}
      </td>
      <td className={tableCell({ className: "text-muted" })}>
        <Rel iso={m.joined_at} />
      </td>
      <td className={tableCell()}>
        <RowMenu
          items={[
            admin &&
              m.role !== "admin" && {
                label: "Edit environment access",
                icon: "pencil",
                run: onEdit,
              },
            (admin || self) && {
              label: self ? "Leave workspace" : "Remove from workspace",
              icon: "out",
              danger: true,
              run: async () => {
                const ok = await ask(
                  self
                    ? "Leave this workspace? You will lose access to its projects."
                    : `Remove ${m.name} from this workspace?`,
                  {
                    confirm: self ? "Leave" : "Remove",
                    danger: true,
                  },
                );
                if (ok)
                  act(async () => {
                    await removeMember(orgId, m.id);
                    if (self) onLeft();
                  });
              },
            },
          ]}
        />
      </td>
    </tr>
  );
}
