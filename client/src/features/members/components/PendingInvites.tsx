import {
  Expiry,
  RowMenu,
  StateDot,
  TableFoot,
  plural,
  scrollX,
  table,
  tableCell,
  tableHead,
  tableRow,
} from "@/components/ui";
import { revokeInvite } from "../api";
import type { PendingInvite } from "../schemas";

const cellMain = "font-medium leading-[1.35] text-ink";

const sect =
  "mb-3 flex items-center justify-between [&_h2]:text-[13.5px] [&_h2]:font-semibold [&_h2]:tracking-[-0.015em]";

export function PendingInvites({
  orgId,
  invites,
  act,
}: {
  orgId: string;
  invites: PendingInvite[];
  act: (fn: () => Promise<unknown>) => Promise<void>;
}) {
  return (
    <section style={{ marginTop: 40 }}>
      <div className={sect}>
        <h2>Pending invitations</h2>
      </div>
      <div className={scrollX()}>
        <table className={table()}>
          <thead>
            <tr>
              <th className={tableHead()}>Email</th>
              <th className={tableHead()} style={{ width: 150 }}>
                Role
              </th>
              <th className={tableHead()}>Invited by</th>
              <th className={tableHead()} style={{ width: 150 }}>
                Expires
              </th>
              <th className={tableHead()} style={{ width: 56 }} />
            </tr>
          </thead>
          <tbody>
            {invites.map((i) => (
              <tr className={tableRow()} key={i.id}>
                <td className={tableCell({ className: cellMain })}>
                  {i.email}
                </td>
                <td className={tableCell({ className: "capitalize" })}>
                  {i.role}
                </td>
                <td className={tableCell({ className: "text-muted" })}>
                  {i.invited_by}
                </td>
                <td className={tableCell()}>
                  {i.expired ? (
                    <StateDot tone="bad">Expired</StateDot>
                  ) : (
                    <Expiry iso={i.expires_at} />
                  )}
                </td>
                <td className={tableCell()}>
                  <RowMenu
                    items={[
                      {
                        label: "Revoke invitation",
                        icon: "trash",
                        danger: true,
                        run: () => act(() => revokeInvite(orgId, i.id)),
                      },
                    ]}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <TableFoot>{plural(invites.length, "pending invitation")}</TableFoot>
      </div>
    </section>
  );
}
