import { NextResponse } from "next/server";
import { extractFromNotes, extractFromUrl } from "@/lib/extract";
import { enrichScriptWithOpenAI } from "@/lib/openai-script";
import { synthesizeScript } from "@/lib/script-synth";
import {
  parseBoolean,
  parseLanguage,
  parseStyle,
  validateNotesInput,
  validateUrlInput,
} from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const language = parseLanguage(body.language);
    const style = parseStyle(body.style);
    const includeIntro = parseBoolean(body.includeIntro, false);
    const mode = body.mode === "notes" ? "notes" : "url";

    const source =
      mode === "notes"
        ? extractFromNotes(validateNotesInput(body.notes))
        : await extractFromUrl(validateUrlInput(body.url));

    const baseInput = {
      title: source.title,
      text: source.text,
      sourceLabel: source.sourceLabel,
      language,
      style,
      includeIntro,
    };

    const script = process.env.OPENAI_API_KEY?.trim()
      ? await enrichScriptWithOpenAI(baseInput)
      : synthesizeScript(baseInput);

    return NextResponse.json(script, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "No se pudo generar el guion.";
    return NextResponse.json(
      { error: message },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
}
