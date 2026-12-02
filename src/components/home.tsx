"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { addDays, addMonths, endOfMonth, startOfMonth } from "date-fns";
import { ArrowRight, CalendarHeart, Loader2, Wine, Share2, Sparkles, Sandwich, Trophy } from "lucide-react";
import confetti from "canvas-confetti";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { EMOJIS } from "@/lib/vibes";
import { iso, pretty } from "@/lib/dates";
import { addRecent, getRecents, type Recent } from "@/lib/local";
import { cn } from "@/lib/utils";


function presets() {
  const now = new Date();
  return [
    { label: "Rest of this month", start: iso(now), end: iso(endOfMonth(now)) },
    { label: "Next month", start: iso(startOfMonth(addMonths(now, 1))), end: iso(endOfMonth(addMonths(now, 1))) },
    { label: "Next 2 weeks", start: iso(now), end: iso(addDays(now, 13)) },
    { label: "Next 30 days", start: iso(now), end: iso(addDays(now, 29)) },
  ];
}

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: 0.08 * i, type: "spring" as const, stiffness: 120, damping: 16 } }),
};

export function Home() {
  const router = useRouter();
  const [ps] = useState(presets);
  const [emoji, setEmoji] = useState("🎉");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [start, setStart] = useState(ps[0].start);
  const [end, setEnd] = useState(ps[0].end);
  const [busy, setBusy] = useState(false);
  const [preset, setPreset] = useState(0);
  const [recents, setRecents] = useState<Recent[]>([]);

  useEffect(() => setRecents(getRecents()), []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, emoji, start, end }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      addRecent({ id: data.id, title: data.title, emoji: data.emoji });
      confetti({ particleCount: 120, spread: 80, origin: { y: 0.7 }, colors: ["#7c3aed", "#db2777", "#f59e0b", "#10b981"] });
      router.push(`/e/${data.id}?new=1`);
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
      <nav className="mb-10 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight">
          <span className="grid size-9 place-items-center rounded-xl bg-[linear-gradient(135deg,#7c3aed,#db2777)] text-white shadow-lg shadow-fuchsia-500/30">
            <CalendarHeart className="size-5" />
          </span>
          Hangout
        </Link>
      </nav>

      <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        {/* Hero */}
        <motion.div initial="hidden" animate="show" className="lg:sticky lg:top-10">
          <motion.div variants={fadeUp} custom={0} className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white/70 px-3 py-1 text-xs font-semibold text-violet-700 backdrop-blur">
            <Sparkles className="size-3.5" /> No sign-ups. Just a link.
          </motion.div>
          <motion.h1 variants={fadeUp} custom={1} className="font-display text-5xl font-extrabold leading-[0.95] tracking-tight sm:text-7xl">
            Find the day <span className="text-gradient">everyone</span> is free.
          </motion.h1>
          <motion.p variants={fadeUp} custom={2} className="mt-5 max-w-md text-lg text-muted-foreground">
            Make an event, send the link to the group chat, and everyone drags across the days they're free for lunch or dinner. Hangout shows you the best day.
          </motion.p>

          <motion.div variants={fadeUp} custom={3} className="mt-8 grid max-w-md grid-cols-3 gap-3">
            {[
              { icon: CalendarHeart, t: "Create", c: "from-violet-500 to-fuchsia-500" },
              { icon: Share2, t: "Share", c: "from-pink-500 to-rose-500" },
              { icon: Trophy, t: "Pick", c: "from-amber-400 to-orange-500" },
            ].map((s, i) => (
              <motion.div
                key={s.t}
                whileHover={{ y: -4, rotate: i === 1 ? 0 : i === 0 ? -2 : 2 }}
                className="rounded-2xl border border-white/70 bg-white/60 p-3 text-center shadow-sm backdrop-blur"
              >
                <span className={cn("mx-auto mb-2 grid size-10 place-items-center rounded-xl bg-gradient-to-br text-white shadow-md", s.c)}>
                  <s.icon className="size-5" />
                </span>
                <span className="text-xs font-bold text-muted-foreground">
                  {i + 1}. {s.t}
                </span>
              </motion.div>
            ))}
          </motion.div>

          <motion.div variants={fadeUp} custom={4} className="relative mt-8 hidden h-28 max-w-md lg:block">
            <div className="absolute left-0 top-2 flex animate-float items-center gap-2 rounded-2xl bg-lunch-soft px-4 py-2 text-sm font-semibold text-amber-800 shadow-md">
              <Sandwich className="size-4" /> Lunch · 4 free
            </div>
            <div className="absolute left-40 top-12 flex animate-float items-center gap-2 rounded-2xl bg-dinner-soft px-4 py-2 text-sm font-semibold text-violet-800 shadow-md [animation-delay:-2s]">
              <Wine className="size-4" /> Dinner · 6 free 🏆
            </div>
          </motion.div>

          <AnimatePresence>
            {recents.length > 0 && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-10 max-w-md">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">Your recent events</p>
                <div className="flex flex-wrap gap-2">
                  {recents.map((r) => (
                    <Link
                      key={r.id}
                      href={`/e/${r.id}`}
                      className="group flex items-center gap-2 rounded-full border bg-white/70 py-1.5 pl-2 pr-3 text-sm font-semibold shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                    >
                      <span className="text-lg">{r.emoji}</span>
                      {r.title}
                      <ArrowRight className="size-3.5 opacity-0 -ml-2 transition-all group-hover:ml-0 group-hover:opacity-100" />
                    </Link>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Form */}
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 90, damping: 15, delay: 0.2 }}
        >
          <Card className="relative overflow-hidden p-5 sm:p-8">
            <div className="absolute inset-x-0 top-0 h-1.5 bg-[linear-gradient(90deg,#7c3aed,#db2777,#f59e0b)]" />
            <form onSubmit={create} className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold">Start a hangout</h2>
                <p className="text-sm text-muted-foreground">Takes 10 seconds, promise.</p>
              </div>

              <div className="space-y-2">
                <Label>Vibe</Label>
                <div className="grid grid-cols-6 gap-2">
                  {EMOJIS.map((e) => (
                    <motion.button
                      type="button"
                      key={e}
                      whileTap={{ scale: 0.85 }}
                      whileHover={{ scale: 1.1, rotate: -6 }}
                      onClick={() => setEmoji(e)}
                      className={cn(
                        "relative grid aspect-square place-items-center rounded-xl text-2xl transition-colors",
                        emoji === e ? "bg-violet-100" : "bg-secondary/60 hover:bg-secondary"
                      )}
                    >
                      {emoji === e && (
                        <motion.span layoutId="emoji-ring" className="absolute inset-0 rounded-xl ring-2 ring-primary" />
                      )}
                      {e}
                    </motion.button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="title">What's the plan?</Label>
                <Input
                  id="title"
                  required
                  maxLength={80}
                  placeholder="December dinner with the gang"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="desc">
                  Details <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Textarea
                  id="desc"
                  maxLength={300}
                  rows={2}
                  placeholder="Somewhere in town, budget-friendly, bring your appetite"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="space-y-3">
                <Label>Which dates could work?</Label>
                <div className="flex flex-wrap gap-2">
                  {ps.map((p, pi) => {
                    const active = pi === preset;
                    return (
                      <button
                        type="button"
                        key={p.label}
                        onClick={() => {
                          setPreset(pi);
                          setStart(p.start);
                          setEnd(p.end);
                        }}
                        className={cn(
                          "relative rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                          active ? "text-white" : "bg-secondary text-secondary-foreground hover:bg-violet-100"
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="preset"
                            className="absolute inset-0 rounded-full bg-[linear-gradient(110deg,#7c3aed,#c026d3)]"
                            transition={{ type: "spring", stiffness: 300, damping: 25 }}
                          />
                        )}
                        <span className="relative">{p.label}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <span className="text-xs font-medium text-muted-foreground">From</span>
                    <Input type="date" value={start} onChange={(e) => {
                        setPreset(-1);
                        setStart(e.target.value);
                      }} required />
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs font-medium text-muted-foreground">To</span>
                    <Input type="date" value={end} min={start} onChange={(e) => {
                        setPreset(-1);
                        setEnd(e.target.value);
                      }} required />
                  </div>
                </div>
                {start && end && start <= end && (
                  <p className="text-xs text-muted-foreground">
                    {pretty(start, "MMM d")} → {pretty(end, "MMM d, yyyy")}
                  </p>
                )}
              </div>

              <Button type="submit" variant="fancy" size="lg" className="w-full" disabled={busy}>
                {busy ? <Loader2 className="animate-spin" /> : <span className="text-lg">{emoji}</span>}
                Create & get the link
                <ArrowRight />
              </Button>
            </form>
          </Card>
        </motion.div>
      </div>
    </main>
  );
}
