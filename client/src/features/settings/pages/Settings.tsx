import { useAuth } from "@/features/auth";
import { pageHead } from "@/components/ui";
import { Backup } from "../components/Backup";
import { TwoFactor } from "../components/TwoFactor";
import { PersonalTokens } from "../components/PersonalTokens";

export default function Settings() {
  const { org, orgId, user } = useAuth();
  return (
    <>
      <div className={pageHead}>
        <div>
          <h1>Settings</h1>
          <p>{user?.email}</p>
        </div>
      </div>
      <TwoFactor />
      <PersonalTokens />
      {org?.role === "admin" && <Backup orgId={orgId!} orgName={org.name} />}
    </>
  );
}
