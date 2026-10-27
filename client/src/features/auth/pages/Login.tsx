import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/features/auth/AuthProvider";
import { input } from "@/components/ui";
import { Field, Password } from "../components/fields";
import { loginSchema, mfaCodeSchema } from "../schemas";
import { Aside, Layout } from "../components/AuthLayout";
import { safeNext, site } from "../components/shared";

// a text-style button
const linkBtn =
  "cursor-pointer border-0 bg-transparent p-0 text-accent hover:underline";

export function Login() {
  const { login, loginMFA } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params);
  const q = params.get("next") ? `?next=${encodeURIComponent(next)}` : "";
  const [challenge, setChallenge] = useState<string | null>(null);
  const [recovery, setRecovery] = useState(false);
  const aside = (
    <Aside
      heading={
        <>
          Everything your app needs to <em>know</em>, and nothing it doesn’t.
        </>
      }
    />
  );
  if (challenge) {
    return (
      <Layout
        key={recovery ? "rc" : "totp"}
        title="Two-factor sign-in"
        cta="Verify"
        aside={aside}
        sub={
          recovery
            ? "Enter one of the recovery codes you saved when you turned on two-factor sign-in. Each code works once."
            : "Enter the 6-digit code from your authenticator app."
        }
        alt={
          <>
            <button
              type="button"
              className={linkBtn}
              onClick={() => setRecovery(!recovery)}
            >
              {recovery ? "Use the authenticator app" : "Use a recovery code"}
            </button>{" "}
            ·{" "}
            <button
              type="button"
              className={linkBtn}
              onClick={() => {
                setChallenge(null);
                setRecovery(false);
              }}
            >
              Start over
            </button>
          </>
        }
        schema={mfaCodeSchema}
        defaultValues={{ code: "" }}
        onSubmit={async ({ code }) => {
          try {
            await loginMFA(challenge, code);
            nav(next);
          } catch (x) {
            if (x.status === 401 && /timed out/i.test(x.message))
              setChallenge(null);
            throw x;
          }
        }}
      >
        {({ register }) =>
          recovery ? (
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
        if (ch) setChallenge(ch);
        else nav(next);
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
