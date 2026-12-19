import { synthesizeScript } from "./script-synth";
import {
  TARGET_MAX_CHARS,
  TARGET_MIN_CHARS,
  countScriptChars,
  countWords,
  estimateTotalCredits,
} from "./credits";
import type { DialogueTurn, Language, ScriptResult, Style } from "./types";

interface EnrichInput {
  title: string;
  text: string;
  sourceLabel: string;
  language: Language;
  style: Style;
  includeIntro: boolean;
}

function styleLabel(style: Style, language: Language): string {
  if (language === "es") {
    if (style === "tech") return "tech y directo";
    if (style === "ejecutivo") return "ejecutivo";
    return "divulgativo";
  }
  if (style === "tech") return "tech and direct";
  if (style === "ejecutivo") return "executive";
  return "explainer";
}

function parseTurns(raw: string): DialogueTurn[] | null {
  try {
    const parsed = JSON.parse(raw) as { turns?: unknown };
    if (!Array.isArray(parsed.turns)) return null;
    const turns: DialogueTurn[] = [];
    for (const item of parsed.turns) {
      if (!item || typeof item !== "object") continue;
      const host = (item as { host?: string }).host;
      const text = (item as { text?: string }).text;
      if ((host !== "A" && host !== "B") || typeof text !== "string") continue;
      const cleaned = text.trim();
      if (cleaned.length < 8 || cleaned.length > 420) continue;
      turns.push({ host, text: cleaned });
    }
    if (turns.length < 8 || turns.length > 12) return null;
    const chars = countScriptChars(turns);
    if (chars < TARGET_MIN_CHARS - 200 || chars > TARGET_MAX_CHARS + 200) {
      return null;
    }
    return turns;
  } catch {
    return null;
  }
}

export async function enrichScriptWithOpenAI(
  input: EnrichInput,
): Promise<ScriptResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return synthesizeScript(input);
  }

  const langName = input.language === "es" ? "Spanish" : "English";
  const prompt = `Write a snappy 2-host mini-podcast dialogue about the source below.
Language: ${langName}. Style: ${styleLabel(input.style, input.language)}.
Hosts: A and B. 8 to 12 short turns. Target ${TARGET_MIN_CHARS}-${TARGET_MAX_CHARS} characters total.
Natural spoken language. No stage directions. No em dashes. No emojis.
Return ONLY JSON: {"turns":[{"host":"A"|"B","text":"..."}]}

Title: ${input.title}
Source:
${input.text.slice(0, 5000)}`;

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.7,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You write concise two-host podcast scripts. Output valid JSON only.",
          },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!response.ok) {
      return synthesizeScript(input);
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) return synthesizeScript(input);

    const turns = parseTurns(content);
    if (!turns) return synthesizeScript(input);

    const characterCount = countScriptChars(turns);
    return {
      title: input.title.slice(0, 120),
      language: input.language,
      style: input.style,
      turns,
      sourceLabel: input.sourceLabel,
      wordCount: countWords(turns.map((t) => t.text).join(" ")),
      characterCount,
      estimatedCredits: estimateTotalCredits(characterCount, input.includeIntro),
      generator: "openai",
    };
  } catch {
    return synthesizeScript(input);
  }
}
