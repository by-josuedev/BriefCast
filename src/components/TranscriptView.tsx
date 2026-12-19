"use client";

import type { DialogueTurn } from "@/lib/types";

interface TranscriptViewProps {
  turns: DialogueTurn[];
  editable?: boolean;
  onChange?: (index: number, text: string) => void;
  title: string;
  hostALabel: string;
  hostBLabel: string;
}

export function TranscriptView({
  turns,
  editable = false,
  onChange,
  title,
  hostALabel,
  hostBLabel,
}: TranscriptViewProps) {
  return (
    <section className="rounded-2xl border border-[var(--line)] bg-white/70 p-5 backdrop-blur">
      <h3 className="font-display text-xl text-[var(--ink)]">{title}</h3>
      <div className="mt-4 space-y-3">
        {turns.map((turn, index) => {
          const isA = turn.host === "A";
          return (
            <div
              key={`${turn.host}-${index}`}
              className={`rounded-xl border px-4 py-3 ${
                isA
                  ? "border-teal-700/20 bg-teal-700/[0.04]"
                  : "border-amber-700/20 bg-amber-700/[0.04]"
              }`}
            >
              <div
                className={`mb-1 text-xs font-semibold uppercase tracking-[0.14em] ${
                  isA ? "text-teal-800" : "text-amber-800"
                }`}
              >
                {isA ? hostALabel : hostBLabel}
              </div>
              {editable ? (
                <textarea
                  value={turn.text}
                  rows={Math.min(5, Math.max(2, Math.ceil(turn.text.length / 70)))}
                  onChange={(e) => onChange?.(index, e.target.value)}
                  className="w-full resize-y rounded-lg border border-transparent bg-transparent text-sm leading-relaxed text-[var(--ink)] outline-none focus:border-[var(--line)] focus:bg-white"
                />
              ) : (
                <p className="text-sm leading-relaxed text-[var(--ink)]">
                  {turn.text}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
