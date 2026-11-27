import type { Row } from "@/lib/types";
import { useRef, useState } from "react";
import { cn } from "@/lib/cn";

// Smooth line through the points. Control points are clamped between the two neighbours so the
// curve never dips below the baseline or overshoots a peak.
function smoothPath(pts: [number, number][]) {
  if (pts.length < 2) return "";
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i],
      p1 = pts[i],
      p2 = pts[i + 1],
      p3 = pts[i + 2] || p2;
    const lo = Math.min(p1[1], p2[1]),
      hi = Math.max(p1[1], p2[1]);
    const c1y = Math.min(hi, Math.max(lo, p1[1] + (p2[1] - p0[1]) / 6));
    const c2y = Math.min(hi, Math.max(lo, p2[1] - (p3[1] - p1[1]) / 6));
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${c1y} ${p2[0] - (p3[0] - p1[0]) / 6},${c2y} ${p2[0]},${p2[1]}`;
  }
  return d;
}

const gridLine = "absolute right-0 left-0 h-px bg-line";

const dot =
  "pointer-events-none absolute size-2.5 rounded-full border-2 border-chart bg-surface opacity-0 [transform:translate(-50%,-50%)] [transition:opacity_0.1s]";

export function Chart({ data }: { data: Row[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const W = 1000,
    H = 240,
    PAD = 14;
  const n = data.length;
  const max = Math.max(1, ...data.map((d) => d.count));
  const top = max <= 4 ? 4 : Math.ceil(max / 4) * 4;
  const fmt = (d: string) =>
    new Date(d + "T00:00:00").toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  const px = (i: number) => (n > 1 ? (i / (n - 1)) * W : W / 2);
  const py = (v: number) => H - (v / top) * (H - PAD);
  const pts: [number, number][] = data.map((d, i) => [px(i), py(d.count)]);
  const line = smoothPath(pts);
  const area = `${line} L${W},${H} L0,${H} Z`;
  const at = (i: number) => ({
    left: `${(px(i) / W) * 100}%`,
    top: `${(py(data[i].count) / H) * 100}%`,
  });
  const onMove = (e: React.MouseEvent) => {
    const r = box.current!.getBoundingClientRect();
    setHover(
      Math.max(
        0,
        Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1))),
      ),
    );
  };
  const last = n - 1;
  return (
    <div className="grid min-h-[230px] flex-1 grid-cols-[28px_1fr] gap-2.5">
      <div className="flex flex-col justify-between pb-[22px] text-right text-muted [font:11px_var(--mono)]">
        {[top, top / 2, 0].map((v) => (
          <span key={v}>{v}</span>
        ))}
      </div>
      <div className="relative pb-[22px]">
        <i className={gridLine} style={{ top: 0 }} />
        <i className={gridLine} style={{ top: "50%" }} />
        <i className={cn(gridLine, "bg-line2")} style={{ bottom: 0 }} />
        <div
          className="absolute inset-x-0 top-0 bottom-[22px] cursor-crosshair [--chart:#3ecf8e] light:[--chart:#1bd488]"
          ref={box}
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
        >
          <svg
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            aria-hidden="true"
            className="[display:block] h-full w-full overflow-visible"
          >
            <defs>
              <linearGradient id="act-grad" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  style={{ stopColor: "var(--chart)", stopOpacity: 0.34 }}
                />
                <stop
                  offset="100%"
                  style={{ stopColor: "var(--chart)", stopOpacity: 0 }}
                />
              </linearGradient>
            </defs>
            <path d={area} fill="url(#act-grad)" />
            <path
              className="fill-none stroke-chart [stroke-width:2.2] [stroke-linecap:round] [stroke-linejoin:round] [vector-effect:non-scaling-stroke]"
              d={line}
            />
          </svg>
          {hover != null && (
            <i
              className="pointer-events-none absolute top-0 bottom-0 w-px bg-line2"
              style={{ left: at(hover).left }}
            />
          )}
          <i
            className={cn(
              dot,
              (hover == null || hover === last) && "opacity-100",
            )}
            style={at(last)}
          />
          {hover != null && hover !== last && (
            <i className={cn(dot, "opacity-100")} style={at(hover)} />
          )}
          {hover != null && (
            <span
              className={cn(
                "pointer-events-none absolute z-3 rounded-[7px] bg-ink px-[9px] py-[5px] text-[12px] whitespace-nowrap text-bg",
                hover < 2
                  ? "[transform:translate(-12px,calc(-100%_-_12px))]"
                  : hover > n - 3
                    ? "[transform:translate(calc(-100%_+_12px),calc(-100%_-_12px))]"
                    : "[transform:translate(-50%,calc(-100%_-_12px))]",
              )}
              style={at(hover)}
            >
              <b className="font-semibold">{data[hover].count}</b> event
              {data[hover].count === 1 ? "" : "s"} ·{" "}
              {hover === last ? "Today" : fmt(data[hover].day)}
            </span>
          )}
        </div>
        <div className="absolute right-0 bottom-0 left-0 flex justify-between text-[11.5px] text-muted">
          <span>{fmt(data[0].day)}</span>
          <span>{fmt(data[Math.floor(n / 2)].day)}</span>
          <span>Today</span>
        </div>
      </div>
    </div>
  );
}
