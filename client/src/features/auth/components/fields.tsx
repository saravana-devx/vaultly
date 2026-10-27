import type { ReactNode } from "react";
import { forwardRef, useState, type InputHTMLAttributes } from "react";
import { field, hint as hintCls, input } from "@/components/ui";
import { site } from "./shared";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={field}>
      <label>
        {label}
        {hint && <span className={hintCls}>{hint}</span>}
      </label>
      {children}
    </div>
  );
}

type PasswordProps = Pick<
  InputHTMLAttributes<HTMLInputElement>,
  "name" | "autoComplete" | "minLength" | "onChange" | "onBlur"
>;

// Takes the props of react-hook-form's register() so it stays an uncontrolled input.
export const Password = forwardRef<HTMLInputElement, PasswordProps>(
  function Password({ minLength, ...rest }, ref) {
    const [show, setShow] = useState(false);
    return (
      <div className="relative">
        <input
          className={input({ ...site, className: "pr-[62px]" })}
          type={show ? "text" : "password"}
          required
          minLength={minLength}
          ref={ref}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          tabIndex={-1}
          className="absolute top-[5px] right-[6px] h-[30px] cursor-pointer rounded-[6px] border-0 bg-transparent px-[10px] py-0 text-[12.5px] font-medium text-muted hover:bg-hover hover:text-ink"
        >
          {show ? "Hide" : "Show"}
        </button>
      </div>
    );
  },
);
