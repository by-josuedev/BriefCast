"use client";

import { useEffect, useRef, useState } from "react";
import { Waveform } from "./Waveform";
import type { EpisodeMeta } from "@/lib/types";

interface EpisodePlayerProps {
  episode: EpisodeMeta;
  audioUrl: string;
  copyLabels: {
    play: string;
    pause: string;
    download: string;
    copyScript: string;
    copied: string;
    speed: string;
  };
  uiLang: "es" | "en";
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec)) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function EpisodePlayer({
  episode,
  audioUrl,
  copyLabels,
  uiLang,
}: EpisodePlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.load();
    setPlaying(false);
    setProgress(0);
  }, [audioUrl]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = speed;
  }, [speed]);

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }
    await audio.play();
    setPlaying(true);
  };

  const onSeek = (ratio: number) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    audio.currentTime = ratio * duration;
    setProgress(ratio);
  };

  const download = () => {
    const a = document.createElement("a");
    a.href = audioUrl;
    a.download = `${episode.title.replace(/[^\w\s-]/g, "").slice(0, 40) || "episodio"}.mp3`;
    a.click();
  };

  const copyScript = async () => {
    const text = episode.turns
      .map((t) => `${t.host === "A" ? "Host A" : "Host B"}: ${t.text}`)
      .join("\n\n");
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <section className="animate-rise rounded-2xl border border-[var(--line)] bg-white/80 p-5 shadow-[0_20px_50px_-36px_rgba(19,32,41,0.45)] backdrop-blur">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[var(--ink-soft)]">
            {uiLang === "es" ? "Reproductor" : "Player"}
          </p>
          <h2 className="font-display mt-1 text-2xl text-[var(--ink)]">
            {episode.title}
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-soft)]">
            {episode.sourceLabel}
            {episode.demo
              ? uiLang === "es"
                ? " · Episodio demo"
                : " · Demo episode"
              : ""}
          </p>
        </div>
        <div className="text-right text-xs text-[var(--ink-soft)]">
          <div>
            {episode.characterCount} chars
            {episode.creditsUsed > 0 ? ` · ~${episode.creditsUsed} cr` : ""}
          </div>
        </div>
      </div>

      <audio
        ref={audioRef}
        src={audioUrl}
        preload="metadata"
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          if (el.duration) setProgress(el.currentTime / el.duration);
        }}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onEnded={() => setPlaying(false)}
      />

      <Waveform progress={progress} playing={playing} onSeek={onSeek} />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggle}
            className="inline-flex h-11 min-w-11 items-center justify-center rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-white transition hover:brightness-110"
          >
            {playing ? copyLabels.pause : copyLabels.play}
          </button>
          <span className="text-sm tabular-nums text-[var(--ink-soft)]">
            {formatTime(progress * duration)} / {formatTime(duration)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-sm text-[var(--ink-soft)]">
            {copyLabels.speed}
            <select
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="rounded-lg border border-[var(--line)] bg-white px-2 py-1.5 text-[var(--ink)]"
            >
              <option value={1}>1x</option>
              <option value={1.25}>1.25x</option>
              <option value={1.5}>1.5x</option>
            </select>
          </label>
          <button
            type="button"
            onClick={download}
            className="rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm font-medium text-[var(--ink)] transition hover:bg-[var(--paper)]"
          >
            {copyLabels.download}
          </button>
          <button
            type="button"
            onClick={copyScript}
            className="rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm font-medium text-[var(--ink)] transition hover:bg-[var(--paper)]"
          >
            {copied ? copyLabels.copied : copyLabels.copyScript}
          </button>
        </div>
      </div>
    </section>
  );
}
