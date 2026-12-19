"use client";

import { useEffect, useMemo, useState } from "react";
import { ModeBadge } from "./ModeBadge";
import { EpisodePlayer } from "./EpisodePlayer";
import { TranscriptView } from "./TranscriptView";
import { DEMO_EPISODES } from "@/lib/demo-episodes";
import { QUICK_EXAMPLES } from "@/lib/examples";
import {
  SOUND_EFFECT_CREDITS,
  countScriptChars,
  estimateTotalCredits,
} from "@/lib/credits";
import type {
  EpisodeMeta,
  InputMode,
  Language,
  ScriptResult,
  StatusResponse,
  Style,
} from "@/lib/types";

type StoredEpisode = {
  episode: EpisodeMeta;
  audioUrl: string;
};

const copy = {
  es: {
    brand: "BriefCast",
    tagline: "Mini podcast de 2 minutos desde cualquier URL o nota.",
    modeDemo: "Modo Demo",
    modeLive: "Modo ElevenLabs",
    modeLoading: "Detectando modo…",
    inputTitle: "Estudio de entrada",
    tabUrl: "URL / GitHub",
    tabNotes: "Notas / Tema",
    language: "Idioma",
    style: "Estilo",
    styles: {
      tech: "Tech y directo",
      divulgativo: "Divulgativo",
      ejecutivo: "Ejecutivo",
    },
    introToggle: "Incluir intro musical (Sound Effects)",
    introCost: `~${SOUND_EFFECT_CREDITS} créditos la primera vez; luego se reutiliza en caché.`,
    examples: "Ejemplos rápidos",
    urlPlaceholder: "https://github.com/owner/repo o artículo público",
    notesPlaceholder: "Pega notas, un brief o el tema del episodio…",
    step1: "1. Generar y editar guion",
    step1Hint: "0 créditos ElevenLabs",
    step2: "2. Sintetizar audio",
    step2Hint: "ElevenLabs TTS + SFX opcional",
    generateScript: "Generar guion",
    generatingScript: "Escribiendo diálogo…",
    synthesize: "Sintetizar mini-podcast",
    synthesizing: "Sintetizando voces…",
    estimated: "Créditos estimados",
    library: "Biblioteca de sesión",
    demoLibrary: "Episodios demo",
    loadDemo: "Reproducir",
    emptyLibrary: "Todavía no hay episodios en esta sesión.",
    scriptTitle: "Guion editable",
    hostA: "Host A",
    hostB: "Host B",
    play: "Play",
    pause: "Pausa",
    download: "Descargar MP3",
    copyScript: "Copiar guion",
    copied: "Copiado",
    speed: "Velocidad",
    errorGeneric: "Algo falló. Inténtalo de nuevo.",
    demoNotice:
      "Sin ELEVENLABS_API_KEY el estudio corre en Modo Demo con episodios de muestra.",
    liveNotice: "API de ElevenLabs detectada. La síntesis en vivo está disponible.",
  },
  en: {
    brand: "BriefCast",
    tagline: "A 2-minute mini-podcast from any URL or notes.",
    modeDemo: "Demo Mode",
    modeLive: "ElevenLabs Mode",
    modeLoading: "Detecting mode…",
    inputTitle: "Input Studio",
    tabUrl: "URL / GitHub",
    tabNotes: "Notes / Topic",
    language: "Language",
    style: "Style",
    styles: {
      tech: "Tech & direct",
      divulgativo: "Explainer",
      ejecutivo: "Executive",
    },
    introToggle: "Include musical intro (Sound Effects)",
    introCost: `~${SOUND_EFFECT_CREDITS} credits the first time; then reused from cache.`,
    examples: "Quick examples",
    urlPlaceholder: "https://github.com/owner/repo or a public article",
    notesPlaceholder: "Paste notes, a brief, or the episode topic…",
    step1: "1. Generate & edit script",
    step1Hint: "0 ElevenLabs credits",
    step2: "2. Synthesize audio",
    step2Hint: "ElevenLabs TTS + optional SFX",
    generateScript: "Generate script",
    generatingScript: "Writing dialogue…",
    synthesize: "Synthesize mini-podcast",
    synthesizing: "Synthesizing voices…",
    estimated: "Estimated credits",
    library: "Session library",
    demoLibrary: "Demo episodes",
    loadDemo: "Play",
    emptyLibrary: "No episodes in this session yet.",
    scriptTitle: "Editable script",
    hostA: "Host A",
    hostB: "Host B",
    play: "Play",
    pause: "Pause",
    download: "Download MP3",
    copyScript: "Copy script",
    copied: "Copied",
    speed: "Speed",
    errorGeneric: "Something went wrong. Try again.",
    demoNotice:
      "Without ELEVENLABS_API_KEY the studio runs in Demo Mode with sample episodes.",
    liveNotice: "ElevenLabs API detected. Live synthesis is available.",
  },
} as const;

export function Studio() {
  const [uiLang, setUiLang] = useState<Language>("es");
  const t = copy[uiLang];

  const [mode, setMode] = useState<"demo" | "live" | "loading">("loading");
  const [inputMode, setInputMode] = useState<InputMode>("url");
  const [url, setUrl] = useState<string>(QUICK_EXAMPLES.github.url);
  const [notes, setNotes] = useState<string>("");
  const [language, setLanguage] = useState<Language>("es");
  const [style, setStyle] = useState<Style>("tech");
  const [includeIntro, setIncludeIntro] = useState(false);

  const [script, setScript] = useState<ScriptResult | null>(null);
  const [busyScript, setBusyScript] = useState(false);
  const [busyAudio, setBusyAudio] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [active, setActive] = useState<StoredEpisode | null>(null);
  const [library, setLibrary] = useState<StoredEpisode[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/status");
        const data = (await res.json()) as StatusResponse;
        if (!cancelled) setMode(data.mode);
      } catch {
        if (!cancelled) setMode("demo");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const estimated = useMemo(() => {
    if (!script) return includeIntro ? SOUND_EFFECT_CREDITS : 0;
    return estimateTotalCredits(countScriptChars(script.turns), includeIntro);
  }, [script, includeIntro]);

  const applyExample = (key: keyof typeof QUICK_EXAMPLES) => {
    const ex = QUICK_EXAMPLES[key];
    setInputMode(ex.mode);
    setUrl(ex.url);
    setNotes(ex.notes);
    setError(null);
  };

  const updateTurn = (index: number, text: string) => {
    if (!script) return;
    const turns = script.turns.map((turn, i) =>
      i === index ? { ...turn, text } : turn,
    );
    const characterCount = countScriptChars(turns);
    setScript({
      ...script,
      turns,
      characterCount,
      estimatedCredits: estimateTotalCredits(characterCount, includeIntro),
    });
  };

  const generateScript = async () => {
    setBusyScript(true);
    setError(null);
    try {
      const res = await fetch("/api/script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: inputMode,
          url,
          notes,
          language,
          style,
          includeIntro,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.errorGeneric);
      setScript(data as ScriptResult);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.errorGeneric);
    } finally {
      setBusyScript(false);
    }
  };

  const synthesize = async () => {
    if (!script) return;
    setBusyAudio(true);
    setError(null);
    try {
      const res = await fetch("/api/synthesize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: script.title,
          sourceLabel: script.sourceLabel,
          language: script.language,
          style: script.style,
          includeIntro,
          turns: script.turns,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.errorGeneric);
      const item: StoredEpisode = {
        episode: data.episode as EpisodeMeta,
        audioUrl: data.audioDataUrl as string,
      };
      setActive(item);
      setLibrary((prev) => [item, ...prev].slice(0, 8));
    } catch (e) {
      setError(e instanceof Error ? e.message : t.errorGeneric);
    } finally {
      setBusyAudio(false);
    }
  };

  const playDemo = (episode: EpisodeMeta) => {
    const item: StoredEpisode = {
      episode,
      audioUrl: `/demo/${episode.id}.mp3`,
    };
    setActive(item);
    setScript({
      title: episode.title,
      language: episode.language,
      style: episode.style,
      turns: episode.turns,
      sourceLabel: episode.sourceLabel,
      wordCount: episode.turns.reduce(
        (n, t) => n + t.text.split(/\s+/).filter(Boolean).length,
        0,
      ),
      characterCount: episode.characterCount,
      estimatedCredits: 0,
      generator: "builtin",
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <header className="animate-rise grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
        <div>
          <ModeBadge
            mode={mode}
            labels={{
              demo: t.modeDemo,
              live: t.modeLive,
              loading: t.modeLoading,
            }}
          />
          <h1 className="font-display mt-4 text-5xl leading-[0.95] tracking-tight text-[var(--ink)] sm:text-6xl">
            {t.brand}
          </h1>
          <p className="mt-3 max-w-xl text-lg text-[var(--ink-soft)]">
            {t.tagline}
          </p>
          <p className="mt-3 max-w-xl text-sm text-[var(--ink-soft)]">
            {mode === "live" ? t.liveNotice : t.demoNotice}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-start gap-2 lg:justify-end">
          <label className="text-sm text-[var(--ink-soft)]">
            UI
            <select
              className="ml-2 rounded-lg border border-[var(--line)] bg-white px-2 py-1.5"
              value={uiLang}
              onChange={(e) => setUiLang(e.target.value as Language)}
            >
              <option value="es">Español</option>
              <option value="en">English</option>
            </select>
          </label>
          <div className="flex h-14 items-end gap-1 rounded-xl border border-[var(--line)] bg-white/70 px-3 py-2">
            {[40, 70, 48, 88, 56, 76, 44, 64].map((h, i) => (
              <span
                key={i}
                className="wave-bar w-1.5 rounded-sm bg-[var(--accent)]"
                style={{
                  height: `${h}%`,
                  animationDelay: `${i * 0.1}s`,
                }}
              />
            ))}
          </div>
        </div>
      </header>

      <section className="animate-rise grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-[var(--line)] bg-white/80 p-5 shadow-[0_20px_50px_-36px_rgba(19,32,41,0.35)] backdrop-blur">
          <h2 className="font-display text-2xl">{t.inputTitle}</h2>

          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => setInputMode("url")}
              className={`rounded-lg px-3 py-2 text-sm font-medium ${
                inputMode === "url"
                  ? "bg-[var(--ink)] text-white"
                  : "border border-[var(--line)] bg-white text-[var(--ink)]"
              }`}
            >
              {t.tabUrl}
            </button>
            <button
              type="button"
              onClick={() => setInputMode("notes")}
              className={`rounded-lg px-3 py-2 text-sm font-medium ${
                inputMode === "notes"
                  ? "bg-[var(--ink)] text-white"
                  : "border border-[var(--line)] bg-white text-[var(--ink)]"
              }`}
            >
              {t.tabNotes}
            </button>
          </div>

          <div className="mt-4">
            {inputMode === "url" ? (
              <input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder={t.urlPlaceholder}
                className="w-full rounded-xl border border-[var(--line)] bg-white px-3 py-3 text-sm outline-none ring-[var(--accent)] focus:ring-2"
              />
            ) : (
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.notesPlaceholder}
                rows={7}
                className="w-full rounded-xl border border-[var(--line)] bg-white px-3 py-3 text-sm outline-none ring-[var(--accent)] focus:ring-2"
              />
            )}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-[var(--ink-soft)]">
              {t.language}
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="mt-1 w-full rounded-lg border border-[var(--line)] bg-white px-2 py-2 text-[var(--ink)]"
              >
                <option value="es">Español</option>
                <option value="en">English</option>
              </select>
            </label>
            <label className="text-sm text-[var(--ink-soft)]">
              {t.style}
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value as Style)}
                className="mt-1 w-full rounded-lg border border-[var(--line)] bg-white px-2 py-2 text-[var(--ink)]"
              >
                <option value="tech">{t.styles.tech}</option>
                <option value="divulgativo">{t.styles.divulgativo}</option>
                <option value="ejecutivo">{t.styles.ejecutivo}</option>
              </select>
            </label>
          </div>

          <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--line)] bg-[var(--paper-2)] p-3">
            <input
              type="checkbox"
              checked={includeIntro}
              onChange={(e) => setIncludeIntro(e.target.checked)}
              className="mt-1"
            />
            <span>
              <span className="block text-sm font-medium text-[var(--ink)]">
                {t.introToggle}
              </span>
              <span className="mt-1 block text-xs text-[var(--ink-soft)]">
                {t.introCost}
              </span>
            </span>
          </label>

          <div className="mt-4">
            <p className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">
              {t.examples}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(Object.keys(QUICK_EXAMPLES) as Array<keyof typeof QUICK_EXAMPLES>).map(
                (key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyExample(key)}
                    className="rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-left text-sm transition hover:border-teal-700/40"
                  >
                    <span className="block font-medium text-[var(--ink)]">
                      {QUICK_EXAMPLES[key].label}
                    </span>
                    <span className="text-xs text-[var(--ink-soft)]">
                      {QUICK_EXAMPLES[key].hint}
                    </span>
                  </button>
                ),
              )}
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={busyScript}
              onClick={generateScript}
              className="rounded-xl bg-[var(--ink)] px-4 py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
            >
              <span className="block">{busyScript ? t.generatingScript : t.generateScript}</span>
              <span className="mt-0.5 block text-xs font-normal text-white/70">
                {t.step1Hint}
              </span>
            </button>
            <button
              type="button"
              disabled={!script || busyAudio || mode !== "live"}
              onClick={synthesize}
              className="rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
            >
              <span className="block">{busyAudio ? t.synthesizing : t.synthesize}</span>
              <span className="mt-0.5 block text-xs font-normal text-white/80">
                {t.step2Hint}
              </span>
            </button>
          </div>

          <div className="mt-4 flex items-center justify-between rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm">
            <span className="text-[var(--ink-soft)]">{t.estimated}</span>
            <span className="font-semibold tabular-nums text-[var(--ink)]">
              ~{estimated}
            </span>
          </div>

          {error ? (
            <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {error}
            </p>
          ) : null}
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--line)] bg-white/70 p-5 backdrop-blur">
            <h3 className="font-display text-xl">{t.demoLibrary}</h3>
            <div className="mt-3 space-y-2">
              {DEMO_EPISODES.map((ep) => (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => playDemo(ep)}
                  className="flex w-full items-center justify-between rounded-xl border border-[var(--line)] bg-white px-3 py-3 text-left transition hover:border-teal-700/40"
                >
                  <span>
                    <span className="block text-sm font-medium text-[var(--ink)]">
                      {ep.title}
                    </span>
                    <span className="text-xs text-[var(--ink-soft)]">
                      {ep.sourceLabel}
                    </span>
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-wide text-teal-800">
                    {t.loadDemo}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--line)] bg-white/70 p-5 backdrop-blur">
            <h3 className="font-display text-xl">{t.library}</h3>
            {library.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--ink-soft)]">{t.emptyLibrary}</p>
            ) : (
              <div className="mt-3 space-y-2">
                {library.map((item) => (
                  <button
                    key={item.episode.id}
                    type="button"
                    onClick={() => setActive(item)}
                    className="flex w-full items-center justify-between rounded-xl border border-[var(--line)] bg-white px-3 py-3 text-left"
                  >
                    <span className="text-sm font-medium text-[var(--ink)]">
                      {item.episode.title}
                    </span>
                    <span className="text-xs text-[var(--ink-soft)]">
                      ~{item.episode.creditsUsed} cr
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {active ? (
        <EpisodePlayer
          episode={active.episode}
          audioUrl={active.audioUrl}
          uiLang={uiLang}
          copyLabels={{
            play: t.play,
            pause: t.pause,
            download: t.download,
            copyScript: t.copyScript,
            copied: t.copied,
            speed: t.speed,
          }}
        />
      ) : null}

      {script ? (
        <TranscriptView
          title={t.scriptTitle}
          turns={script.turns}
          editable
          onChange={updateTurn}
          hostALabel={t.hostA}
          hostBLabel={t.hostB}
        />
      ) : active ? (
        <TranscriptView
          title={t.scriptTitle}
          turns={active.episode.turns}
          hostALabel={t.hostA}
          hostBLabel={t.hostB}
        />
      ) : null}
    </div>
  );
}
