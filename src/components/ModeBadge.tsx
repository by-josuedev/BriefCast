"use client";

interface ModeBadgeProps {
  mode: "demo" | "live" | "loading";
  labels: {
    demo: string;
    live: string;
    loading: string;
  };
}

export function ModeBadge({ mode, labels }: ModeBadgeProps) {
  const isDemo = mode === "demo";
  const isLive = mode === "live";
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium tracking-wide ${
        isLive
          ? "border-teal-700/30 bg-teal-700/10 text-teal-900"
          : isDemo
            ? "border-amber-700/30 bg-amber-500/10 text-amber-950"
            : "border-[var(--line)] bg-white/60 text-[var(--ink-soft)]"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isLive
            ? "live-dot bg-teal-700"
            : isDemo
              ? "bg-amber-700"
              : "bg-slate-400"
        }`}
      />
      {mode === "loading" ? labels.loading : isLive ? labels.live : labels.demo}
    </span>
  );
}
