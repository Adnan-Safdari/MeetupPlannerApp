"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import confetti from "canvas-confetti";
import { toast } from "sonner";
import {
  ArrowLeft,
  BarChart3,
  CalendarDays,
  CalendarHeart,
  Check,
  Copy,
  Eraser,
  Loader2,
  MousePointerClick,
  PartyPopper,
  Share2,
  Sparkles,
  Wand2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { AvatarStack } from "@/components/avatar";
import { BRUSHES, Painter } from "@/components/calendar";
import { Results } from "@/components/results";
import { daysBetween, isWeekend, pretty, todayIso } from "@/lib/dates";
import { addRecent, getLastName, getMe, newId, setLastName, setMe, type Me } from "@/lib/local";
import type { Brush, DayMark, MeetEvent } from "@/lib/types";
import { cn } from "@/lib/utils";

type Tab = "mine" | "results";

export function EventView({ id }: { id: string }) {
  const isNew = useSearchParams().get("new") === "1";
  const [ev, setEv] = useState<MeetEvent | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [tab, setTab] = useState<Tab>("mine");
  const [me, setMeState] = useState<Me>({ id: "", name: "", secret: "" });
  const [days, setDays] = useState<Record<string, DayMark>>({});
  const [dirty, setDirty] = useState(false);
  const [brush, setBrush] = useState<Brush>("both");
  const [saving, setSaving] = useState(false);
  const [showShare, setShowShare] = useState(isNew);

  const load = useCallback(async () => {
    const res = await fetch(`/api/events/${id}`, { cache: "no-store" });
    if (res.status === 404) return setNotFound(true);
    const data: MeetEvent = await res.json();
    setEv(data);
    return data;
  }, [id]);

  // First load: figure out who "me" is from localStorage.
  useEffect(() => {
    load().then((data) => {
      if (!data) return;
      addRecent({ id: data.id, title: data.title, emoji: data.emoji });
      // This browser's identity for this event. Saved right away so the secret is never lost.
      const stored = getMe(id);
      const self: Me = {
        id: stored?.id ?? newId(),
        name: stored?.name ?? getLastName(),
        secret: stored?.secret ?? newId() + newId(),
      };
      setMe(id, self);
      const p = data.participants.find((x) => x.id === self.id);
      setMeState({ ...self, name: p?.name ?? self.name });
      setDays(p?.days ?? {});
      if (p) setTab("results");
    });
  }, [id, load]);

  // Keep results fresh when coming back to the tab.
  useEffect(() => {
    const onVis = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [load]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const selectable = useMemo(
    () => (ev ? daysBetween(ev.start, ev.end).filter((d) => d >= todayIso()) : []),
    [ev]
  );
  const counts = useMemo(() => {
    const v = Object.values(days);
    return { free: v.filter((m) => m !== "busy").length, busy: v.filter((m) => m === "busy").length };
  }, [days]);

  const paint = (fn: (prev: Record<string, DayMark>) => Record<string, DayMark>) => {
    setDays(fn);
    setDirty(true);
  };

  async function share() {
    const url = `${location.origin}/e/${id}`;
    const text = `${ev?.emoji} ${ev?.title} — mark the days you're free!`;
    if (navigator.share) {
      try {
        await navigator.share({ title: ev?.title, text, url });
        return;
      } catch {
        /* cancelled, fall through to copy */
      }
    }
    await navigator.clipboard.writeText(url);
    toast.success("Link copied! Drop it in the group chat 🎉");
  }

  async function save() {
    if (!me.name.trim()) {
      toast.error("Add your name first so friends know it's you");
      document.getElementById("name")?.focus();
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/events/${id}/responses`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: me.id, secret: me.secret, name: me.name, days }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn't save");
      setEv(data);
      setDirty(false);
      setMe(id, { ...me, name: me.name.trim() });
      setLastName(me.name.trim());
      confetti({ particleCount: 140, spread: 90, origin: { y: 0.85 }, colors: ["#7c3aed", "#db2777", "#f59e0b", "#10b981"] });
      toast.success("You're in! Here's how everyone lines up");
      setTab("results");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function removeMine() {
    if (!confirm("Remove your answers from this event?")) return;
    const res = await fetch(`/api/events/${id}/responses`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: me.id, secret: me.secret }),
    });
    const data = await res.json();
    if (!res.ok) return toast.error(data.error || "Couldn't remove");
    setEv(data);
    setDays({});
    setDirty(false);
    toast("Your answers were removed");
  }

  const fillRest = () =>
    paint((prev) => {
      const next = { ...prev };
      for (const d of selectable) if (!next[d]) next[d] = brush;
      return next;
    });
  const fillWeekends = () =>
    paint((prev) => {
      const next = { ...prev };
      for (const d of selectable) if (isWeekend(d)) next[d] = brush;
      return next;
    });

  if (notFound)
    return (
      <main className="grid flex-1 place-items-center p-6 text-center">
        <div>
          <div className="mb-4 text-6xl">🫥</div>
          <h1 className="font-display text-3xl font-bold">This hangout doesn't exist</h1>
          <p className="mt-2 text-muted-foreground">Double-check the link, or start a new one.</p>
          <Button asChild className="mt-6">
            <Link href="/">Create an event</Link>
          </Button>
        </div>
      </main>
    );

  if (!ev) return <EventSkeleton />;

  const activeBrush = BRUSHES.find((b) => b.id === brush)!;

  return (
    <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-3 pb-36 pt-4 sm:px-6 sm:pt-8">
      <nav className="mb-6 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 rounded-full py-1 pr-3 text-sm font-semibold text-muted-foreground transition hover:text-foreground">
          <ArrowLeft className="size-4" />
          <span className="grid size-7 place-items-center rounded-lg bg-[linear-gradient(135deg,#7c3aed,#db2777)] text-white">
            <CalendarHeart className="size-4" />
          </span>
          <span className="font-display text-base font-extrabold text-foreground">Hangout</span>
        </Link>
        <Button variant="outline" size="sm" onClick={share}>
          <Share2 /> Share
        </Button>
      </nav>

      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 110, damping: 16 }}
        className="mb-6 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"
      >
        <div className="flex items-start gap-4">
          <motion.div
            initial={{ scale: 0, rotate: -30 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.1 }}
            className="grid size-16 shrink-0 animate-float place-items-center rounded-3xl bg-white text-4xl shadow-lg shadow-violet-500/15 sm:size-20 sm:text-5xl"
          >
            {ev.emoji}
          </motion.div>
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">{ev.title}</h1>
            {ev.description && <p className="mt-1 max-w-xl text-muted-foreground">{ev.description}</p>}
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-muted-foreground shadow-sm">
              <CalendarDays className="size-3.5" />
              {pretty(ev.start, "MMM d")} – {pretty(ev.end, "MMM d, yyyy")}
            </p>
          </div>
        </div>
        {ev.participants.length > 0 && (
          <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
            <AvatarStack names={ev.participants.map((p) => p.name)} />
            {ev.participants.length} responded
          </div>
        )}
      </motion.header>

      {/* Fresh event: share prompt */}
      <AnimatePresence>
        {showShare && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <Card className="mb-6 flex flex-col gap-4 border-violet-200 bg-[linear-gradient(120deg,#f5f3ff,#fdf2f8)] p-5 sm:flex-row sm:items-center">
              <PartyPopper className="size-8 shrink-0 text-fuchsia-500" />
              <div className="flex-1">
                <p className="font-display text-lg font-bold">Your hangout is live!</p>
                <p className="text-sm text-muted-foreground">Mark your own days below, then send this link to your friends.</p>
              </div>
              <div className="flex gap-2">
                <Button variant="fancy" onClick={share}>
                  <Copy /> Copy link
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setShowShare(false)} aria-label="Dismiss">
                  ✕
                </Button>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tabs */}
      <div className="mb-6 inline-flex rounded-full border bg-white/70 p-1 shadow-sm backdrop-blur">
        {(
          [
            { id: "mine", label: "My availability", icon: MousePointerClick },
            { id: "results", label: "Results", icon: BarChart3 },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setTab(t.id);
              if (t.id === "results") load();
            }}
            className={cn(
              "relative flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-colors sm:px-5",
              tab === t.id ? "text-white" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {tab === t.id && (
              <motion.span
                layoutId="tab"
                className="absolute inset-0 rounded-full bg-[linear-gradient(110deg,#7c3aed,#c026d3)] shadow-md shadow-fuchsia-500/30"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
              />
            )}
            <t.icon className="relative size-4" />
            <span className="relative">{t.label}</span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {tab === "results" ? (
          <motion.div key="results" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
            <Results ev={ev} meId={me.id} onEditMine={() => setTab("mine")} onRemoveMine={removeMine} />
          </motion.div>
        ) : (
          <motion.div
            key="mine"
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 30 }}
            className="flex flex-col gap-4 lg:grid lg:grid-cols-[320px_1fr] lg:gap-6"
          >
            {/* Controls */}
            <div className="contents lg:block lg:space-y-4 lg:sticky lg:top-6 lg:self-start">
              <Card className="order-1 p-4 sm:p-5">
                <label htmlFor="name" className="mb-2 block text-sm font-bold">
                  Your name
                </label>
                <Input
                  id="name"
                  placeholder="e.g. Sam"
                  maxLength={40}
                  value={me.name}
                  onChange={(e) => {
                    setMeState((m) => ({ ...m, name: e.target.value }));
                    setDirty(true);
                  }}
                />
              </Card>

              <Card className="order-2 sticky top-2 z-20 bg-white/90 p-3 sm:p-5 lg:static">
                <p className="mb-3 hidden text-sm font-bold sm:block">Pick a brush, then tap or drag over days</p>
                <div className="grid grid-cols-4 gap-2">
                  {BRUSHES.map((b) => (
                    <motion.button
                      key={b.id}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setBrush(b.id)}
                      className={cn(
                        "relative flex flex-col items-center gap-1.5 rounded-2xl p-2 text-xs font-bold transition-colors",
                        brush === b.id ? "text-foreground" : "text-muted-foreground hover:bg-secondary"
                      )}
                    >
                      {brush === b.id && (
                        <motion.span
                          layoutId="brush"
                          className="absolute inset-0 rounded-2xl bg-violet-50 ring-2 ring-primary"
                          transition={{ type: "spring", stiffness: 400, damping: 30 }}
                        />
                      )}
                      <span className={cn("relative grid size-9 place-items-center rounded-xl shadow-sm", b.swatch)}>
                        <b.icon className={cn("size-4", b.id === "busy" ? "text-rose-600" : b.id === "lunch" ? "text-amber-950" : "text-white")} />
                      </span>
                      <span className="relative">{b.label}</span>
                    </motion.button>
                  ))}
                </div>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={brush}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="mt-3 text-center text-xs text-muted-foreground"
                  >
                    Painting <b className="text-foreground">{activeBrush.label}</b> · {activeBrush.hint}. Tap a painted day again to erase.
                  </motion.p>
                </AnimatePresence>
              </Card>

              <Card className="order-4 p-4 sm:p-5">
                <p className="mb-3 text-sm font-bold">Quick fill with “{activeBrush.label}”</p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" onClick={fillRest}>
                    <Wand2 /> All empty days
                  </Button>
                  <Button size="sm" variant="secondary" onClick={fillWeekends}>
                    <Sparkles /> Weekends
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => paint(() => ({}))}>
                    <Eraser /> Clear
                  </Button>
                </div>
              </Card>
            </div>

            {/* Calendar */}
            <Card className="order-3 p-3 sm:p-6">
              <Painter start={ev.start} end={ev.end} value={days} onChange={paint} brush={brush} />
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sticky save bar */}
      <AnimatePresence>
        {tab === "mine" && (
          <motion.div
            initial={{ y: 120, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 120, opacity: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 24 }}
            className="fixed inset-x-0 bottom-0 z-40 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-5"
          >
            <div className="mx-auto flex max-w-xl items-center gap-3 rounded-full border border-white/70 bg-white/85 p-2 pl-5 shadow-2xl shadow-violet-500/20 backdrop-blur-xl">
              <div className="flex-1 text-sm">
                <motion.span key={counts.free} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className="inline-block font-extrabold text-primary">
                  {counts.free}
                </motion.span>{" "}
                free ·{" "}
                <motion.span key={`b${counts.busy}`} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className="inline-block font-extrabold text-rose-500">
                  {counts.busy}
                </motion.span>{" "}
                busy
                {dirty && <span className="ml-2 hidden text-xs text-amber-600 sm:inline">• unsaved</span>}
              </div>
              <Button variant="fancy" onClick={save} disabled={saving} className={cn(dirty && "animate-pulse [animation-duration:2s]")}>
                {saving ? <Loader2 className="animate-spin" /> : <Check />}
                Save
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

export function EventSkeleton() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-3 pt-8 sm:px-6">
      <div className="mb-8 flex items-center gap-4">
        <div className="size-20 animate-pulse rounded-3xl bg-white/80" />
        <div className="space-y-3">
          <div className="h-8 w-64 animate-pulse rounded-xl bg-white/80" />
          <div className="h-4 w-40 animate-pulse rounded-xl bg-white/60" />
        </div>
      </div>
      <div className="grid grid-cols-7 gap-2">
        {Array.from({ length: 35 }).map((_, i) => (
          <div key={i} className="aspect-square animate-pulse rounded-2xl bg-white/70" style={{ animationDelay: `${i * 30}ms` }} />
        ))}
      </div>
    </main>
  );
}
