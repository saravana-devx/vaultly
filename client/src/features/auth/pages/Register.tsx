import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/features/auth/AuthProvider";
import { cn, input } from "@/components/ui";
import { Field, Password } from "../components/fields";
import { registerFormSchema } from "../schemas";
import { Aside, Layout } from "../components/AuthLayout";
import { safeNext, site } from "../components/shared";

const strength = (p: string) =>
  p.length === 0
    ? 0
    : Math.min(
        4,
        Number(p.length >= 8) +
          Number(p.length >= 12) +
          Number(/[A-Z]/.test(p) && /[a-z]/.test(p)) +
          Number(/\d/.test(p) && /[^A-Za-z0-9]/.test(p)),
      ) || 1;

const labels = ["", "Weak", "Okay", "Good", "Strong"];

export function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params);
  const q = params.get("next") ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <Layout
      title="Create your workspace"
      sub="Set up secure storage for your team in a minute."
      cta="Create account"
      aside={
        <Aside
          heading={
            <>
              Give every secret a <em>home</em> and a history.
            </>
          }
        />
      }
      alt={
        <>
          Already have an account? <Link to={`/login${q}`}>Sign in</Link>
        </>
      }
      schema={registerFormSchema}
      defaultValues={{ name: "", email: "", new: "", org: "" }}
      onSubmit={async (v) => {
        await register({
          name: v.name,
          email: v.email,
          password: v.new,
          org_name: v.org,
        });
        nav(next);
      }}
    >
      {({ register: field, watch }) => {
        const pw = watch("new");
        const s = strength(pw);
        return (
          <>
            <Field label="Full name">
              <input
                {...field("name")}
                className={input(site)}
                required
                autoFocus
                autoComplete="name"
                placeholder="Lily Morgan"
              />
            </Field>
            <Field label="Work email">
              <input
                {...field("email")}
                className={input(site)}
                type="email"
                required
                autoComplete="email"
                placeholder="you@company.com"
              />
            </Field>
            <Field
              label="Password"
              hint={pw ? labels[s] : "At least 8 characters"}
            >
              <Password
                {...field("new")}
                autoComplete="new-password"
                minLength={8}
              />
              <div className="mt-[2px] flex gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <i
                    key={i}
                    className={cn(
                      "h-[3px] flex-1 rounded-[2px] bg-line2 [transition:background_.2s]",
                      i < s &&
                        (s === 1
                          ? "bg-danger"
                          : s === 2
                            ? "bg-warn"
                            : "bg-accent"),
                    )}
                  />
                ))}
              </div>
            </Field>
            <Field label="Workspace name" hint="Optional">
              <input
                {...field("org")}
                className={input(site)}
                placeholder="Vaultly"
              />
            </Field>
          </>
        );
      }}
    </Layout>
  );
}
