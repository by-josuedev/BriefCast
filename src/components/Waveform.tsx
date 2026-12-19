"use client";

interface WaveformProps {
  progress: number;
  playing: boolean;
  onSeek: (ratio: number) => void;
}

const BARS = [
  28, 46, 34, 62, 40, 72, 38, 58, 44, 68, 36, 54, 48, 70, 42, 60, 32, 66, 50, 74,
  40, 56, 34, 64, 46, 70, 38, 58, 44, 62, 36, 52,
];

export function Waveform({ progress, playing, onSeek }: WaveformProps) {
  return (
    <div
      className="group relative flex h-16 cursor-pointer items-end gap-[3px] rounded-xl border border-[var(--line)] bg-white/70 px-3 py-2"
      role="slider"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      tabIndex={0}
      onClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
        onSeek(ratio);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") onSeek(Math.min(1, progress + 0.05));
        if (e.key === "ArrowLeft") onSeek(Math.max(0, progress - 0.05));
      }}
    >
      {BARS.map((h, i) => {
        const filled = i / BARS.length <= progress;
        return (
          <span
            key={i}
            className={`wave-bar w-full max-w-[8px] rounded-sm ${
              filled ? "bg-[var(--accent)]" : "bg-[var(--line)]"
            }`}
            style={{
              height: `${h}%`,
              animationPlayState: playing ? "running" : "paused",
              animationDelay: `${(i % 8) * 0.08}s`,
            }}
          />
        );
      })}
    </div>
  );
}
