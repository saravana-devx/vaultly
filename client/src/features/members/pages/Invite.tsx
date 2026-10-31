import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { logoutRequest, useAuth } from "@/features/auth";
import { acceptInvite, getInvite } from "../api";
import { Logo } from "@/components/ui";
import { button, cn, spinner } from "@/components/ui";
import { useQuery } from "@tanstack/react-query";

// .alert is not in primitives.ts
const alert =
  "mb-4 rounded-[8px] bg-danger-soft px-3 py-[10px] text-[13.5px] text-danger";
// the old global .block rule also gave the block buttons a 36px bottom margin
const primaryBlock = button({
  context: "site",
  variant: "primary",
  size: "lg",
  block: true,
  className: "mb-9",
});
const title = "text-[40px] leading-[1.05] font-bold tracking-[-0.02em]";
const sub = "mt-2.5 mb-[30px] text-muted";
const alt =
  "mt-6 text-[14px] text-muted [&_a]:font-medium [&_a]:text-ink [&_a]:underline [&_a]:decoration-line2 [&_a]:underline-offset-[3px] [&_a:hover]:decoration-ink";

export default function Invite() {
  const { token } = useParams();
  const { user, loading, reloadOrgs, switchOrg } = useAuth();
  const nav = useNavigate();
  const [actionErr, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const { data: inv = null, error } = useQuery({
    queryKey: [`/invites/${token}`],
    queryFn: () => getInvite(token!),
  });
  const err = actionErr || error?.message || "";

  const accept = async () => {
    setBusy(true);
    setErr("");
    try {
      const orgId = await acceptInvite(token!);
      await reloadOrgs();
      switchOrg(orgId);
      nav("/dashboard");
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  };
  const next = encodeURIComponent(`/invite/${token}`);
  const state = inv?.state;
  return (
    <div className="grid min-h-full grid-cols-[1fr]">
      <div className="flex min-h-screen flex-col items-center px-[clamp(24px,5vw,64px)] py-7">
        <header className="flex w-full items-center justify-between">
          <Link to="/">
            <Logo />
          </Link>
        </header>
        <div className="m-auto w-full max-w-[380px] py-10 text-center">
          {!inv && !err && <div className={cn(spinner, "mx-auto")} />}
          {err && !inv && (
            <>
              <h1 className={title}>Invitation not found</h1>
              <p className={sub}>{err}</p>
              <Link className={button({ context: "site" })} to="/">
                Go home
              </Link>
            </>
          )}
          {inv && state !== "pending" && (
            <>
              <h1 className={title}>
                {state === "accepted"
                  ? "Already accepted"
                  : "Invitation expired"}
              </h1>
              <p className={sub}>
                {state === "accepted"
                  ? "This invitation has already been used."
                  : "Ask an admin to send a new one."}
              </p>
              <Link
                className={button({ context: "site" })}
                to={user ? "/dashboard" : "/login"}
              >
                {user ? "Open dashboard" : "Sign in"}
              </Link>
            </>
          )}
          {inv && state === "pending" && (
            <>
              <h1 className={title}>Join {inv.org}</h1>
              <p className={sub}>
                <b>{inv.invited_by}</b> invited you as <b>{inv.role}</b>.<br />
                For <span className="font-mono">{inv.email_hint}</span>
              </p>
              {err && (
                <div className={alert} role="alert">
                  {err}
                </div>
              )}
              {loading ? null : user ? (
                <>
                  <button
                    className={primaryBlock}
                    disabled={busy}
                    onClick={accept}
                  >
                    {busy ? "Joining…" : `Accept as ${user.email}`}
                  </button>
                  <p className={alt}>
                    Wrong account?{" "}
                    <Link
                      to={`/login?next=${next}`}
                      onClick={async () => {
                        await logoutRequest().catch(() => {});
                      }}
                    >
                      Switch
                    </Link>
                  </p>
                </>
              ) : (
                <>
                  <Link
                    className={primaryBlock}
                    to={`${inv.has_account ? "/login" : "/register"}?next=${next}`}
                  >
                    {inv.has_account
                      ? "Sign in to accept"
                      : "Create account to accept"}
                  </Link>
                  <p className={alt}>
                    {inv.has_account ? (
                      <>
                        No account yet?{" "}
                        <Link to={`/register?next=${next}`}>Create one</Link>
                      </>
                    ) : (
                      <>
                        Already have an account?{" "}
                        <Link to={`/login?next=${next}`}>Sign in</Link>
                      </>
                    )}
                  </p>
                </>
              )}
            </>
          )}
        </div>
        <footer className="text-[12.5px] text-muted" />
      </div>
    </div>
  );
}
