import { Link } from "react-router-dom";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/cn";
import { pillClass, tile } from "./styles";

export function Stat({
  icon,
  label,
  caption,
  value,
  pill,
  foot,
  to,
}: {
  icon?: string;
  label: string;
  caption?: string;
  value: any;
  pill?: any;
  foot?: string;
  to?: string;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2.5 text-[13.5px] text-ink2">
        <span className="inline-flex items-center gap-[11px]">
          <i className={tile()}>
            <Icon name={icon} size={16} />
          </i>
          {label}
        </span>
        {caption && <small className="text-[12px] text-muted">{caption}</small>}
      </div>
      <div className="mt-[18px] flex flex-wrap items-center gap-3">
        <b className="text-[32px] leading-none font-semibold tracking-[-0.035em] tabular-nums">
          {value ?? "–"}
        </b>
        {pill && <span className={pillClass(pill[1])}>{pill[0]}</span>}
      </div>
      <div className="mt-3.5 text-[12.5px] text-muted">{foot || " "}</div>
    </>
  );
  const box =
    "[display:block] rounded-[14px] border border-line bg-surface px-[22px] py-5 [transition:border-color_0.12s,box-shadow_0.12s]";
  return to ? (
    <Link
      className={cn(
        box,
        "hover:border-line2 hover:shadow-[0_6px_20px_-12px_rgba(0,0,0,0.4)] light:hover:shadow-[0_10px_28px_-16px_rgba(20,35,42,0.35)]",
      )}
      to={to}
    >
      {body}
    </Link>
  ) : (
    <div className={box}>{body}</div>
  );
}
