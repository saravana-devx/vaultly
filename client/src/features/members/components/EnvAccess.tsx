import { chip, input } from "@/components/ui";
import type { EnvRoles } from "../schemas";

const ENV_LEVELS = [
  ["inherit", "Same as workspace role"],
  ["none", "No access"],
  ["viewer", "Viewer (read only)"],
  ["developer", "Developer (read & write)"],
];

export function EnvAccess({
  slugs,
  value,
  onChange,
}: {
  slugs: string[];
  value: EnvRoles;
  onChange: (value: EnvRoles) => void;
}) {
  if (!slugs.length)
    return (
      <p className="text-muted" style={{ fontSize: 13 }}>
        Create a project to set per-environment access.
      </p>
    );
  return (
    <div className="grid gap-2.5">
      {slugs.map((s) => (
        <label
          key={s}
          className="grid grid-cols-[110px_1fr] items-center gap-3"
        >
          <span className={chip({ isStatic: true })}>{s}</span>
          <select
            className={input({ kind: "select" })}
            value={value[s] || "inherit"}
            onChange={(e) => onChange({ ...value, [s]: e.target.value })}
          >
            {ENV_LEVELS.map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  );
}
