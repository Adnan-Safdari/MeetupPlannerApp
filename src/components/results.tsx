"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Ban, Crown, Flame, HelpCircle, Wine, Pencil, Sandwich, Trash2, X } from "lucide-react";
import { Avatar, AvatarStack } from "@/components/avatar";
import { Badge, Card } from "@/components/ui/card";
import { MonthCalendar } from "@/components/calendar";
import { daysBetween, pretty, todayIso } from "@/lib/dates";
import type { MeetEvent } from "@/lib/types";
import { cn } from "@/lib/utils";

type DayStat = { lunch: string[]; dinner: string[]; busy: string[]; unknown: string[] };
type Option = { date: string; slot: "lunch" | "dinner"; names: string[] };

function useStats(ev: MeetEvent) {
  return useMemo(() => {
    const today = todayIso();
    const byDay: Record<string, DayStat> = {};
    for (const d of daysBetween(ev.start, ev.end)) {
      const s: DayStat = { lunch: [], dinner: [], busy: [], unknown: [] };
      for (const p of ev.participants) {
        const m = p.days[d];
        if (m === "lunch" || m === "both") s.lunch.push(p.name);
        if (m === "dinner" || m === "both") s.dinner.push(p.name);
        if (m === "busy") s.busy.push(p.name);
        if (!m) s.unknown.push(p.name);
      }
      byDay[d] = s;
    }
    const options: Option[] = Object.entries(byDay)
      .filter(([d]) => d >= today)
      .flatMap(([date, s]) => [
        { date, slot: "lunch" as const, names: s.lunch },
        { date, slot: "dinner" as const, names: s.dinner },
      ])
      .filter((o) => o.names.length > 0)
      .sort((a, b) => b.names.length - a.names.length || a.date.localeCompare(b.date));
    return { byDay, options, top: options[0] };
  }, [ev]);
}

export function Results({
  ev,
  meId,
  onEditMine,
  onRemoveMine,
}: {
  ev: MeetEvent;
  meId?: string;
  onEditMine: () => void;
  onRemoveMine: () => void;
}) {
  const { byDay, options, top } = useStats(ev);
  const [selected, setSelected] = useState<string | null>(null);
  const n = ev.participants.length;

  if (n === 0) {
    return (
      <Card className="p-10 text-center">
        <motion.div animate={{ rotate: [0, -10, 10, 0] }} transition={{ repeat: Infinity, duration: 2.5 }} className="mb-3 text-5xl">
          👀
        </motion.div>
        <h3 className="font-display text-xl font-bold">Nobody's answered yet</h3>
        <p className="mt-1 text-muted-foreground">Share the link and the results will show up here.</p>
      </Card>
    );
  }

  const best = top?.names.length ?? 0;
  const topDays = new Set(options.filter((o) => o.names.length === best).map((o) => o.date));
  const sel = selected ? byDay[selected] : null;

  return (
    <div className="space-y-6">
      {/* Winner */}
      {top && (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 140, damping: 14 }}>
          <div className="relative overflow-hidden rounded-3xl bg-[linear-gradient(120deg,#7c3aed,#c026d3_55%,#f43f5e)] p-6 text-white shadow-xl shadow-fuchsia-500/30 sm:p-8">
            <div className="absolute -right-10 -top-10 size-40 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute -bottom-16 left-10 size-48 rounded-full bg-amber-300/20 blur-3xl" />
            <div className="relative flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-white/80">
                  <Crown className="size-4" /> Best pick so far
                </p>
                <h2 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">
                  {pretty(top.date, "EEEE, MMM d")}
                </h2>
                <p className="mt-1 flex items-center gap-2 text-lg font-semibold text-white/90">
                  {top.slot === "lunch" ? <Sandwich className="size-5" /> : <Wine className="size-5" />}
                  {top.slot === "lunch" ? "Lunch" : "Dinner"} · {top.names.length}/{n} free
                  {top.names.length === n && n > 1 && <Flame className="size-5 text-amber-300" />}
                </p>
              </div>
              <AvatarStack names={top.names} max={6} />
            </div>
          </div>
        </motion.div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Heatmap */}
        <Card className="self-start p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold">Group heatmap</h3>
            <span className="text-xs text-muted-foreground">Tap a day for details</span>
          </div>
          <MonthCalendar
            start={ev.start}
            end={ev.end}
            renderCell={(d, inRange, isPast) => {
              const s = byDay[d];
              const disabled = !inRange || isPast || !s;
              if (disabled)
                return (
                  <div className="flex aspect-square items-start rounded-[10px] p-1.5 text-sm font-bold text-muted-foreground/30">
                    {Number(d.slice(8))}
                  </div>
                );
              const l = s.lunch.length;
              const dn = s.dinner.length;
              const max = Math.max(l, dn);
              const heat = max / n;
              const crowned = topDays.has(d) && best > 0;
              return (
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setSelected(selected === d ? null : d)}
                  className={cn(
                    "relative flex aspect-square w-full flex-col justify-between rounded-[10px] p-1 text-left text-sm font-bold transition-shadow sm:rounded-[14px] sm:p-1.5",
                    selected === d ? "ring-2 ring-foreground ring-offset-2" : "hover:shadow-md",
                    max === 0 && "border shadow-sm",
                    heat > 0.5 ? "text-white" : "text-foreground"
                  )}
                  style={{
                    background:
                      max === 0
                        ? s.busy.length > 0
                          ? "var(--busy-soft)"
                          : "white"
                        : `color-mix(in oklch, var(--primary) ${Math.round(15 + heat * 85)}%, white)`,
                  }}
                >
                  <span className="leading-none">{Number(d.slice(8))}</span>
                  {crowned && (
                    <motion.span
                      animate={{ y: [0, -3, 0] }}
                      transition={{ repeat: Infinity, duration: 1.6 }}
                      className="absolute -right-1.5 -top-2 text-sm drop-shadow"
                    >
                      👑
                    </motion.span>
                  )}
                  {max > 0 && (
                    <span className="flex items-center gap-0.5 self-end text-[10px] font-extrabold leading-none sm:text-xs">
                      {max}
                      <span className="opacity-70">/{n}</span>
                    </span>
                  )}
                  {max === 0 && s.busy.length > 0 && <Ban className="size-3 self-end text-rose-400" />}
                </motion.button>
              );
            }}
          />
          <div className="mt-5 flex items-center gap-2 text-[11px] font-semibold text-muted-foreground">
            fewer
            <span className="h-2 flex-1 rounded-full bg-[linear-gradient(90deg,color-mix(in_oklch,var(--primary)_15%,white),var(--primary))]" />
            more people free
          </div>
        </Card>

        <div className="space-y-6">
          {/* Selected day */}
          <AnimatePresence mode="wait">
            {sel && selected && (
              <motion.div
                key={selected}
                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.97 }}
              >
                <Card className="p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="font-display text-lg font-bold">{pretty(selected, "EEEE, MMM d")}</h3>
                    <button onClick={() => setSelected(null)} className="rounded-full p-1.5 hover:bg-secondary">
                      <X className="size-4" />
                    </button>
                  </div>
                  <div className="space-y-3">
                    <PeopleRow icon={<Sandwich className="size-4 text-amber-500" />} label="Lunch" names={sel.lunch} tone="bg-lunch-soft" />
                    <PeopleRow icon={<Wine className="size-4 text-violet-500" />} label="Dinner" names={sel.dinner} tone="bg-dinner-soft" />
                    <PeopleRow icon={<Ban className="size-4 text-rose-500" />} label="Busy" names={sel.busy} tone="bg-busy-soft" />
                    <PeopleRow icon={<HelpCircle className="size-4 text-muted-foreground" />} label="Didn't say" names={sel.unknown} tone="bg-muted" />
                  </div>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Top options */}
          <Card className="p-5">
            <h3 className="mb-4 font-display text-lg font-bold">Top options</h3>
            {options.length === 0 ? (
              <p className="text-sm text-muted-foreground">No overlapping free slots yet.</p>
            ) : (
              <ol className="space-y-2">
                {options.slice(0, 5).map((o, i) => (
                  <motion.li
                    key={o.date + o.slot}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.06 }}
                    onClick={() => setSelected(o.date)}
                    className="flex cursor-pointer items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-secondary"
                  >
                    <span
                      className={cn(
                        "grid size-8 shrink-0 place-items-center rounded-full text-sm font-extrabold",
                        i === 0 ? "bg-amber-400 text-amber-950" : "bg-secondary text-muted-foreground"
                      )}
                    >
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{pretty(o.date)}</p>
                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        {o.slot === "lunch" ? <Sandwich className="size-3" /> : <Wine className="size-3" />}
                        {o.slot === "lunch" ? "Lunch" : "Dinner"}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-xs font-bold">
                        {o.names.length}/{n}
                      </span>
                      <span className="h-1.5 w-16 overflow-hidden rounded-full bg-secondary">
                        <motion.span
                          className="block h-full rounded-full bg-[linear-gradient(90deg,#7c3aed,#db2777)]"
                          initial={{ width: 0 }}
                          animate={{ width: `${(o.names.length / n) * 100}%` }}
                          transition={{ delay: 0.2 + i * 0.06, type: "spring", stiffness: 80 }}
                        />
                      </span>
                    </div>
                  </motion.li>
                ))}
              </ol>
            )}
          </Card>

          {/* People */}
          <Card className="p-5">
            <h3 className="mb-4 flex items-center gap-2 font-display text-lg font-bold">
              Who's answered <Badge>{n}</Badge>
            </h3>
            <ul className="space-y-1">
              <AnimatePresence initial={false}>
                {ev.participants.map((p) => {
                  const free = Object.values(p.days).filter((m) => m !== "busy").length;
                  const busy = Object.values(p.days).filter((m) => m === "busy").length;
                  return (
                    <motion.li
                      layout
                      key={p.id}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="group flex items-center gap-3 rounded-2xl p-2 hover:bg-secondary/70"
                    >
                      <Avatar name={p.name} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">
                          {p.name} {p.id === meId && <span className="font-medium text-primary">(you)</span>}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {free} free · {busy} busy
                        </p>
                      </div>
                      {p.id === meId && (
                        <>
                          <button
                            onClick={onEditMine}
                            title="Edit my answers"
                            className="rounded-full p-2 text-muted-foreground transition hover:bg-white hover:text-primary"
                          >
                            <Pencil className="size-4" />
                          </button>
                          <button
                            onClick={onRemoveMine}
                            title="Remove my answers"
                            className="rounded-full p-2 text-muted-foreground transition hover:bg-white hover:text-destructive"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </>
                      )}
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

function PeopleRow({ icon, label, names, tone }: { icon: React.ReactNode; label: string; names: string[]; tone: string }) {
  return (
    <div className={cn("rounded-2xl p-3", tone)}>
      <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide">
        {icon} {label} <span className="text-muted-foreground">· {names.length}</span>
      </p>
      {names.length === 0 ? (
        <p className="text-xs text-muted-foreground">—</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {names.map((nm) => (
            <span key={nm} className="flex items-center gap-1.5 rounded-full bg-white/80 py-0.5 pl-0.5 pr-2.5 text-xs font-semibold">
              <Avatar name={nm} className="size-5 text-[9px] ring-0" />
              {nm}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
