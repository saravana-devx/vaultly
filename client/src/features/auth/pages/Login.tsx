import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/features/auth/AuthProvider";
import { Icon, input } from "@/components/ui";
import { authApi, type MfaChallenge, type MfaMethod } from "@/lib/api";
import { getPasskey } from "@/lib/webauthn";
import { Field, Password } from "../components/fields";
import { loginSchema, mfaCodeSchema, passkeyStepSchema } from "../schemas";
import { Aside, Layout } from "../components/AuthLayout";
import { safeNext, site } from "../components/shared";

// a text-style button
const linkBtn =
  "cursor-pointer border-0 bg-transparent p-0 text-accent hover:underline";

type Mode = "passkey" | "totp" | "recovery";

const firstMode = (methods: MfaMethod[]): Mode =>
  methods.includes("passkey")
    ? "passkey"
    : methods.includes("totp")
      ? "totp"
      : "recovery";

const SUB: Record<Mode, string> = {
  passkey:
    "Use your passkey: your browser will ask for your fingerprint, face or device PIN.",
  totp: "Enter the 6-digit code from your authenticator app.",
  recovery:
    "Enter one of the recovery codes you saved when you turned on two-factor sign-in. Each code works once.",
};

export function Login() {
  const { login, loginMFA, loginRecovery, loginPasskey } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params);
  const q = params.get("next") ? `?next=${encodeURIComponent(next)}` : "";
  const [mfa, setMfa] = useState<MfaChallenge | null>(null);
  const [mode, setMode] = useState<Mode>("totp");
  // The passkey options are fetched as soon as the step shows, so clicking the button can open the
  // browser prompt straight away (Safari only allows it right after a click).
  const options = useRef<Promise<any> | null>(null);
  const prefetch = (ch: string) => {
    options.current = authApi.passkeyOptions(ch);
    options.current.catch(() => {}); // reported when the button is clicked
  };
  useEffect(() => {
    if (mfa && mode === "passkey") prefetch(mfa.challenge);
  }, [mfa, mode]);

  const aside = (
    <Aside
      heading={
        <>
          Everything your app needs to <em>know</em>, and nothing it doesn’t.
        </>
      }
    />
  );

  if (mfa) {
    const startOver = () => setMfa(null);
    // a sign-in challenge lives 5 minutes and dies after 5 wrong answers
    const onExpired = (x: any) => {
      if (x.status === 401 && /timed out/i.test(x.message)) startOver();
      throw x;
    };
    const switches = (
      [
        ["passkey", "Use your passkey", "passkey"],
        ["totp", "Use the authenticator app", "totp"],
        ["recovery", "Use a recovery code", "recovery_code"],
      ] as const
    ).filter(([m, , method]) => m !== mode && mfa.methods.includes(method));
    const alt = (
      <>
        {switches.map(([m, label]) => (
          <span key={m}>
            <button
              type="button"
              className={linkBtn}
              onClick={() => setMode(m)}
            >
              {label}
            </button>{" "}
            ·{" "}
          </span>
        ))}
        <button type="button" className={linkBtn} onClick={startOver}>
          Start over
        </button>
      </>
    );

    if (mode === "passkey") {
      return (
        <Layout
          key="passkey"
          title="Confirm it’s you"
          cta="Use passkey"
          aside={aside}
          sub={SUB.passkey}
          alt={alt}
          schema={passkeyStepSchema}
          defaultValues={{}}
          onSubmit={async () => {
            try {
              const opts = await (options.current ??
                authApi.passkeyOptions(mfa.challenge));
              options.current = null;
              const credential = await getPasskey(opts);
              await loginPasskey(mfa.challenge, credential);
              nav(next);
            } catch (x) {
              // each set of options answers once: get fresh ones for the next click
              prefetch(mfa.challenge);
              onExpired(x);
            }
          }}
        >
          {() => (
            <div className="mb-6 flex items-center gap-3 rounded-[10px] border border-line px-4 py-3 text-[13.5px] text-muted">
              <Icon name="key2" size={22} className="text-accent" />
              Your passkey never leaves your device. Vaultly only checks its
              signature.
            </div>
          )}
        </Layout>
      );
    }

    return (
      <Layout
        key={mode}
        title="Two-factor sign-in"
        cta="Verify"
        aside={aside}
        sub={SUB[mode]}
        alt={alt}
        schema={mfaCodeSchema}
        defaultValues={{ code: "" }}
        onSubmit={async ({ code }) => {
          try {
            if (mode === "recovery") await loginRecovery(mfa.challenge, code);
            else await loginMFA(mfa.challenge, code);
            nav(next);
          } catch (x) {
            onExpired(x);
          }
        }}
      >
        {({ register }) =>
          mode === "recovery" ? (
            <Field label="Recovery code">
              <input
                {...register("code")}
                className={input({ ...site, className: "font-mono" })}
                required
                autoFocus
                autoComplete="off"
                spellCheck={false}
                placeholder="k7m2q-x9p4t"
              />
            </Field>
          ) : (
            <Field label="Code">
              <input
                {...register("code")}
                className={input({
                  ...site,
                  className:
                    "text-center font-mono text-[18px] tracking-[0.25em]",
                })}
                required
                autoFocus
                autoComplete="one-time-code"
                inputMode="numeric"
                pattern="[0-9 ]{6,7}"
                maxLength={7}
                placeholder="123 456"
              />
            </Field>
          )
        }
      </Layout>
    );
  }
  return (
    <Layout
      title="Welcome back"
      sub="Sign in to your workspace."
      cta="Sign in"
      aside={aside}
      alt={
        <>
          Don’t have an account? <Link to={`/register${q}`}>Create one</Link>
        </>
      }
      schema={loginSchema}
      defaultValues={{ email: "", password: "" }}
      onSubmit={async ({ email, password }) => {
        const ch = await login(email, password);
        if (ch) {
          setMode(firstMode(ch.methods));
          setMfa(ch);
        } else nav(next);
      }}
    >
      {({ register }) => (
        <>
          <Field label="Email">
            <input
              {...register("email")}
              className={input(site)}
              type="email"
              required
              autoFocus
              autoComplete="email"
              placeholder="you@company.com"
            />
          </Field>
          <Field label="Password">
            <Password
              {...register("password")}
              autoComplete="current-password"
            />
          </Field>
        </>
      )}
    </Layout>
  );
}
