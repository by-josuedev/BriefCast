import { NextResponse } from "next/server";
import { concatMp3, bufferToDataUrl } from "@/lib/audio-concat";
import {
  countScriptChars,
  estimateTtsCredits,
} from "@/lib/credits";
import {
  getOrCreateIntroSting,
  isLiveMode,
  synthesizeSpeech,
  voiceForHost,
} from "@/lib/elevenlabs";
import {
  parseBoolean,
  parseLanguage,
  parseStyle,
  validateTurns,
} from "@/lib/validation";
import type { EpisodeMeta } from "@/lib/types";

export const maxDuration = 120;

export async function POST(request: Request) {
  try {
    if (!isLiveMode()) {
      return NextResponse.json(
        {
          error:
            "Modo Demo activo. Configura ELEVENLABS_API_KEY en el servidor para sintetizar audio en vivo.",
          mode: "demo",
        },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }

    const body = (await request.json()) as Record<string, unknown>;
    const turns = validateTurns(body.turns);
    const language = parseLanguage(body.language);
    const style = parseStyle(body.style);
    const includeIntro = parseBoolean(body.includeIntro, false);
    const title =
      typeof body.title === "string" && body.title.trim()
        ? body.title.trim().slice(0, 120)
        : "Mini episodio";
    const sourceLabel =
      typeof body.sourceLabel === "string" && body.sourceLabel.trim()
        ? body.sourceLabel.trim().slice(0, 160)
        : "Fuente";

    const chunks: Buffer[] = [];
    let sfxCredits = 0;

    if (includeIntro) {
      const intro = await getOrCreateIntroSting();
      chunks.push(intro.audio);
      sfxCredits = intro.credits;
    }

    for (const turn of turns) {
      const audio = await synthesizeSpeech(turn.text, voiceForHost(turn.host));
      chunks.push(audio);
    }

    const combined = concatMp3(chunks);
    const characterCount = countScriptChars(turns);
    const creditsUsed = estimateTtsCredits(characterCount) + sfxCredits;

    const episode: EpisodeMeta = {
      id: `ep-${Date.now()}`,
      title,
      language,
      style,
      sourceLabel,
      createdAt: new Date().toISOString(),
      durationEstimateSec: Math.max(60, Math.round(characterCount / 14)),
      characterCount,
      creditsUsed,
      includeIntro,
      turns,
      demo: false,
    };

    return NextResponse.json(
      {
        episode,
        audioDataUrl: bufferToDataUrl(combined),
        creditsUsed,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "No se pudo sintetizar el audio.";
    return NextResponse.json(
      { error: message },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
}
