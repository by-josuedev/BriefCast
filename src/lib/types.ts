export type Language = "es" | "en";
export type Style = "tech" | "divulgativo" | "ejecutivo";
export type Host = "A" | "B";
export type InputMode = "url" | "notes";

export interface DialogueTurn {
  host: Host;
  text: string;
}

export interface ScriptResult {
  title: string;
  language: Language;
  style: Style;
  turns: DialogueTurn[];
  sourceLabel: string;
  wordCount: number;
  characterCount: number;
  estimatedCredits: number;
  generator: "builtin" | "openai";
}

export interface EpisodeMeta {
  id: string;
  title: string;
  language: Language;
  style: Style;
  sourceLabel: string;
  createdAt: string;
  durationEstimateSec: number;
  characterCount: number;
  creditsUsed: number;
  includeIntro: boolean;
  turns: DialogueTurn[];
  demo?: boolean;
}

export interface StatusResponse {
  mode: "demo" | "live";
  hasOpenAI: boolean;
  voices: { hostA: string; hostB: string };
}
