"use client";

import { useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Ban, Wine, Sandwich, Utensils } from "lucide-react";
import { monthGrids, todayIso } from "@/lib/dates";
import type { Brush, DayMark } from "@/lib/types";
import { cn } from "@/lib/utils";

export const BRUSHES: { id: Brush; label: string; hint: string; icon: typeof Sandwich; swatch: string }[] = [
  { id: "both", label: "Both", hint: "lunch & dinner", icon: Utensils, swatch: "bg-[linear-gradient(135deg,var(--lunch)_50%,var(--dinner)_50%)]" },
  { id: "lunch", label: "Lunch", hint: "midday meal", icon: Sandwich, swatch: "bg-lunch" },
  { id: "dinner", label: "Dinner", hint: "evening meal", icon: Wine, swatch: "bg-dinner" },
  { id: "busy", label: "Busy", hint: "can't make it", icon: Ban, swatch: "busy-stripes" },
];

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

/** Shared month layout used by both the painter and the results heatmap. */
export function MonthCalendar({
  start,
  end,
  renderCell,
  gridProps,
}: {
  start: string;
  end: string;
  renderCell: (date: string, inRange: boolean, isPast: boolean, isToday: boolean) => React.ReactNode;
  gridProps?: React.ComponentProps<"div">;
}) {
  const months = useMemo(() => monthGrids(start, end), [start, end]);
  const today = todayIso();
  return (
    <div className="space-y-8">
      {months.map((m, mi) => (
        <motion.div
          key={m.key}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: mi * 0.08 }}
        >
          <h3 className="mb-3 font-display text-lg font-bold">{m.label}</h3>
          <div className="mb-1.5 grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold uppercase text-muted-foreground">
            {WEEKDAYS.map((w, i) => (
              <span key={i} className={i >= 5 ? "text-fuchsia-500" : ""}>
                {w}
              </span>
            ))}
          </div>
          <div {...gridProps} className={cn("grid grid-cols-7 gap-1.5 sm:gap-2", gridProps?.className)}>
            {m.cells.map((d, i) =>
              d ? (
                <div key={d}>{renderCell(d, d >= start && d <= end, d < today, d === today)}</div>
              ) : (
                <div key={`e${i}`} />
              )
            )}
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function MarkFill({ mark }: { mark?: DayMark }) {
  return (
    <AnimatePresence initial={false}>
      {mark && (
        <motion.span
          key={mark}
          initial={{ scale: 0.3, opacity: 0, rotate: -12 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          exit={{ scale: 0.5, opacity: 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 22 }}
          className={cn(
            "absolute inset-0 rounded-[inherit]",
            mark === "both" && "bg-[linear-gradient(135deg,var(--lunch)_0%,var(--lunch)_48%,var(--dinner)_52%,var(--dinner)_100%)]",
            mark === "lunch" && "bg-lunch",
            mark === "dinner" && "bg-dinner",
            mark === "busy" && "busy-stripes"
          )}
        />
      )}
    </AnimatePresence>
  );
}

function MarkIcon({ mark }: { mark?: DayMark }) {
  if (!mark) return null;
  const cls = "size-3.5 sm:size-4";
  return (
    <motion.span
      key={mark}
      initial={{ y: 6, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="relative flex items-center gap-0.5"
    >
      {mark === "both" && (
        <>
          <Sandwich className={cn(cls, "text-amber-950/80")} />
          <Wine className={cn(cls, "text-white")} />
        </>
      )}
      {mark === "lunch" && <Sandwich className={cn(cls, "text-amber-950/80")} />}
      {mark === "dinner" && <Wine className={cn(cls, "text-white")} />}
      {mark === "busy" && <Ban className={cn(cls, "text-rose-600")} />}
    </motion.span>
  );
}

/** Drag across days to paint them with the current brush. Works with mouse and touch. */
export function Painter({
  start,
  end,
  value,
  onChange,
  brush,
}: {
  start: string;
  end: string;
  value: Record<string, DayMark>;
  onChange: (fn: (prev: Record<string, DayMark>) => Record<string, DayMark>) => void;
  brush: Brush;
}) {
  const drag = useRef<{ mode: Brush | "erase"; seen: Set<string> } | null>(null);

  const apply = (d: string, mode: Brush | "erase") => {
    onChange((prev) => {
      const next = { ...prev };
      if (mode === "erase") delete next[d];
      else next[d] = mode;
      return next;
    });
  };

  const dateAt = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-date]");
    return el && !el.dataset.disabled ? el.dataset.date! : null;
  };

  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (!drag.current) return;
      const d = dateAt(e.clientX, e.clientY);
      if (d && !drag.current.seen.has(d)) {
        drag.current.seen.add(d);
        apply(d, drag.current.mode);
        navigator.vibrate?.(5);
      }
    };
    const up = () => (drag.current = null);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <MonthCalendar
      start={start}
      end={end}
      gridProps={{
        className: "touch-none select-none",
        onPointerDown: (e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          const d = dateAt(e.clientX, e.clientY);
          if (!d) return;
          e.preventDefault();
          // Starting on a day that already has this brush = erase mode for this drag.
          const mode = value[d] === brush ? "erase" : brush;
          drag.current = { mode, seen: new Set([d]) };
          apply(d, mode);
          navigator.vibrate?.(8);
        },
      }}
      renderCell={(d, inRange, isPast, isToday) => {
        const disabled = !inRange || isPast;
        const mark = value[d];
        return (
          <div
            data-date={d}
            data-disabled={disabled || undefined}
            className={cn(
              "relative flex aspect-square flex-col items-center justify-between rounded-[10px] border p-1 pb-1.5 text-sm font-bold transition-[transform,box-shadow] duration-150 sm:rounded-[14px] sm:p-1.5",
              disabled
                ? "cursor-not-allowed border-transparent bg-transparent text-muted-foreground/30"
                : "cursor-pointer bg-white/90 shadow-sm hover:-translate-y-0.5 hover:shadow-md active:scale-95",
              mark && !disabled && "border-transparent shadow-md",
              isToday && !mark && "ring-2 ring-primary/50"
            )}
          >
            {!disabled && <MarkFill mark={mark} />}
            <span
              className={cn(
                "relative self-start leading-none",
                mark === "dinner" && "text-white",
                mark === "both" && "text-amber-950",
                mark === "lunch" && "text-amber-950",
                mark === "busy" && "text-rose-700 line-through decoration-2"
              )}
            >
              {Number(d.slice(8))}
            </span>
            {!disabled && <MarkIcon mark={mark} />}
          </div>
        );
      }}
    />
  );
}
