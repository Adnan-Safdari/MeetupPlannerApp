import { cn } from "@/lib/utils";

const GRADIENTS = [
  "from-violet-500 to-fuchsia-500",
  "from-amber-400 to-orange-500",
  "from-sky-400 to-indigo-500",
  "from-emerald-400 to-teal-500",
  "from-rose-400 to-pink-500",
  "from-lime-400 to-emerald-500",
  "from-cyan-400 to-blue-500",
  "from-orange-400 to-rose-500",
];

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h);
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      title={name}
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-xs font-bold text-white ring-2 ring-white shadow-sm",
        GRADIENTS[hash(name.toLowerCase()) % GRADIENTS.length],
        className
      )}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

export function AvatarStack({ names, max = 5 }: { names: string[]; max?: number }) {
  const shown = names.slice(0, max);
  return (
    <span className="flex -space-x-2">
      {shown.map((n, i) => (
        <Avatar key={n + i} name={n} className="size-7 text-[10px]" />
      ))}
      {names.length > max && (
        <span className="inline-flex size-7 items-center justify-center rounded-full bg-secondary text-[10px] font-bold ring-2 ring-white">
          +{names.length - max}
        </span>
      )}
    </span>
  );
}
