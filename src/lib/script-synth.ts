import {
  TARGET_MAX_CHARS,
  TARGET_MIN_CHARS,
  countScriptChars,
  countWords,
  estimateTotalCredits,
} from "./credits";
import type { DialogueTurn, Language, ScriptResult, Style } from "./types";

interface SynthInput {
  title: string;
  text: string;
  sourceLabel: string;
  language: Language;
  style: Style;
  includeIntro: boolean;
}

const HOST_A = {
  es: ["Alex", "bienvenida", "contexto"],
  en: ["Alex", "welcome", "context"],
} as const;

function sentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 40)
    .slice(0, 18);
}

function pickFacts(text: string, count: number): string[] {
  const pool = sentences(text);
  if (!pool.length) {
    const chunks = text
      .split(/\n+/)
      .map((l) => l.trim())
      .filter((l) => l.length > 30)
      .slice(0, count);
    return chunks.length ? chunks : [text.slice(0, 180)];
  }
  const step = Math.max(1, Math.floor(pool.length / count));
  const out: string[] = [];
  for (let i = 0; i < pool.length && out.length < count; i += step) {
    out.push(pool[i]!.slice(0, 220));
  }
  return out;
}

function trimToTarget(turns: DialogueTurn[]): DialogueTurn[] {
  let chars = countScriptChars(turns);
  const result = turns.map((t) => ({ ...t }));
  while (chars > TARGET_MAX_CHARS && result.length > 8) {
    result.pop();
    chars = countScriptChars(result);
  }
  while (chars > TARGET_MAX_CHARS) {
    const longest = result.reduce(
      (best, turn, idx) =>
        turn.text.length > result[best]!.text.length ? idx : best,
      0,
    );
    const words = result[longest]!.text.split(/\s+/);
    if (words.length < 8) break;
    result[longest]!.text = words.slice(0, Math.floor(words.length * 0.85)).join(" ");
    chars = countScriptChars(result);
  }
  return result;
}

function expandTurn(text: string, extra: string, maxLen = 320): string {
  if (text.length >= 180) return text.slice(0, maxLen);
  const merged = `${text} ${extra}`.replace(/\s+/g, " ").trim();
  return merged.slice(0, maxLen);
}

function padIfShort(
  turns: DialogueTurn[],
  language: Language,
  style: Style,
  facts: string[],
): DialogueTurn[] {
  const next = turns.map((t) => ({ ...t }));
  let chars = countScriptChars(next);

  const fillers =
    language === "es"
      ? [
          "Eso cambia cómo priorizas el siguiente experimento.",
          "Conviene medirlo en un ciclo corto antes de escalar.",
          "La claridad aquí vale más que añadir otra capa.",
          "Si lo pruebas hoy, quédate con una métrica única.",
        ]
      : [
          "That changes how you prioritize the next experiment.",
          "Measure it in a short cycle before you scale.",
          "Clarity here beats adding another layer.",
          "If you try it today, keep one single metric.",
        ];

  let i = 0;
  while (chars < TARGET_MIN_CHARS && i < next.length) {
    const fact = facts[i % Math.max(facts.length, 1)] || fillers[i % fillers.length]!;
    next[i]!.text = expandTurn(next[i]!.text, fact);
    chars = countScriptChars(next);
    i += 1;
  }

  const closers: Record<Language, Record<Style, [string, string]>> = {
    es: {
      tech: [
        "Si quieres probarlo hoy, empieza por el README y un caso mínimo. Eso reduce fricción y deja señal clara.",
        "Exacto. Menos ceremonia, más señal. Así cierras el episodio con algo accionable y medible.",
      ],
      divulgativo: [
        "La idea para llevarte: entiende el problema, luego el atajo, y al final el porqué importa de verdad.",
        "Y si te quedó una duda, vuelve al material original con esa lupa. Ahí está el valor práctico.",
      ],
      ejecutivo: [
        "En una frase: hay una apuesta clara, un riesgo medible y un siguiente paso concreto para esta semana.",
        "Perfecto. Prioriza ese siguiente paso y mide impacto en la próxima iteración sin ampliar alcance.",
      ],
    },
    en: {
      tech: [
        "If you try it today, start with the README and one minimal case. That cuts friction and keeps signal clear.",
        "Exactly. Less ceremony, more signal. Close the episode with something actionable and measurable.",
      ],
      divulgativo: [
        "Takeaway: learn the problem, then the shortcut, then why it truly matters in practice.",
        "And if a question remains, revisit the source with that lens. That is the practical value.",
      ],
      ejecutivo: [
        "In one line: a clear bet, a measurable risk, and a concrete next step for this week.",
        "Great. Prioritize that next step and measure impact on the next iteration without growing scope.",
      ],
    },
  };

  chars = countScriptChars(next);
  if (chars < TARGET_MIN_CHARS && next.length <= 10) {
    const [a, b] = closers[language][style];
    next.push({ host: "A", text: a });
    next.push({ host: "B", text: b });
  }

  while (next.length > 12) next.pop();
  return trimToTarget(next);
}

function buildSpanish(
  title: string,
  facts: string[],
  style: Style,
): DialogueTurn[] {
  const f = (i: number) => facts[i % facts.length] || title;
  if (style === "tech") {
    return [
      { host: "A", text: `Hoy abrimos ${title}. En dos minutos: qué es, por qué importa y qué probar primero.` },
      { host: "B", text: `Vamos directos. El núcleo parece este: ${f(0)}` },
      { host: "A", text: `Claro. Si lo miras como sistema, el detalle clave es: ${f(1)}` },
      { host: "B", text: `¿Y el trade-off? Porque siempre hay uno.` },
      { host: "A", text: `El trade-off típico está en complejidad versus control. Aquí se nota en: ${f(2)}` },
      { host: "B", text: `Para alguien técnico, ¿cuál es el primer experimento útil?` },
      { host: "A", text: `Uno pequeño: valida el flujo feliz, luego rompe un caso borde. Contexto útil: ${f(3)}` },
      { host: "B", text: `Me gusta. Señales de que funciona: menos pasos manuales y feedback más rápido.` },
      { host: "A", text: `Exacto. Si además documentas la decisión, el equipo no pierde el hilo.` },
      { host: "B", text: `Cierre rápido: ${title} vale la pena cuando necesitas velocidad sin perder claridad.` },
    ];
  }
  if (style === "ejecutivo") {
    return [
      { host: "A", text: `Brief ejecutivo de ${title}. Objetivo: decisión en dos minutos.` },
      { host: "B", text: `¿Cuál es la oportunidad?` },
      { host: "A", text: `La oportunidad se resume así: ${f(0)}` },
      { host: "B", text: `¿Impacto esperado?` },
      { host: "A", text: `Impacto potencial en tiempo, foco o coste. Se apoya en: ${f(1)}` },
      { host: "B", text: `Riesgos principales.` },
      { host: "A", text: `Riesgo de adopción y de alcance. Mitigación: piloto corto. Señal relevante: ${f(2)}` },
      { host: "B", text: `Recomendación.` },
      { host: "A", text: `Recomiendo un piloto de una semana con métrica única de éxito.` },
      { host: "B", text: `Siguiente paso: dueño claro, fecha y revisión. Contexto: ${f(3)}` },
    ];
  }
  return [
    { host: "A", text: `Vamos con ${title}. Te lo cuento fácil, sin perder lo importante.` },
    { host: "B", text: `Empieza por el problema. ¿Qué intenta resolver?` },
    { host: "A", text: `El problema de fondo es este: ${f(0)}` },
    { host: "B", text: `Y la idea central, ¿cómo se entiende en una frase?` },
    { host: "A", text: `En una frase: ${f(1)}` },
    { host: "B", text: `Dame un ejemplo concreto para aterrizarlo.` },
    { host: "A", text: `Imagina esto: ${f(2)} Ahí se ve el valor real.` },
    { host: "B", text: `¿Qué suele confundir a la gente la primera vez?` },
    { host: "A", text: `Confunden la herramienta con el resultado. Mira también: ${f(3)}` },
    { host: "B", text: `Entonces, ¿qué te llevas de este episodio?` },
    { host: "A", text: `Que ${title} brilla cuando reduces ruido y te quedas con la señal.` },
  ];
}

function buildEnglish(
  title: string,
  facts: string[],
  style: Style,
): DialogueTurn[] {
  const f = (i: number) => facts[i % facts.length] || title;
  if (style === "tech") {
    return [
      { host: "A", text: `Today we open ${title}. In two minutes: what it is, why it matters, and what to try first.` },
      { host: "B", text: `Straight to it. The core looks like this: ${f(0)}` },
      { host: "A", text: `Right. As a system, the key detail is: ${f(1)}` },
      { host: "B", text: `And the trade-off? There is always one.` },
      { host: "A", text: `Complexity versus control. You can see it here: ${f(2)}` },
      { host: "B", text: `For a technical listener, what is the first useful experiment?` },
      { host: "A", text: `A small one: validate the happy path, then break an edge case. Useful context: ${f(3)}` },
      { host: "B", text: `Love that. Signals of success: fewer manual steps and faster feedback.` },
      { host: "A", text: `Exactly. Document the decision so the team keeps the thread.` },
      { host: "B", text: `Quick close: ${title} is worth it when you need speed without losing clarity.` },
    ];
  }
  if (style === "ejecutivo") {
    return [
      { host: "A", text: `Executive brief on ${title}. Goal: a decision in two minutes.` },
      { host: "B", text: `What is the opportunity?` },
      { host: "A", text: `The opportunity in short: ${f(0)}` },
      { host: "B", text: `Expected impact?` },
      { host: "A", text: `Impact on time, focus, or cost. Supported by: ${f(1)}` },
      { host: "B", text: `Main risks.` },
      { host: "A", text: `Adoption and scope risk. Mitigation: a short pilot. Relevant signal: ${f(2)}` },
      { host: "B", text: `Recommendation.` },
      { host: "A", text: `Run a one-week pilot with a single success metric.` },
      { host: "B", text: `Next step: clear owner, date, and review. Context: ${f(3)}` },
    ];
  }
  return [
    { host: "A", text: `Let's cover ${title}. Simple, without losing what matters.` },
    { host: "B", text: `Start with the problem. What does it try to solve?` },
    { host: "A", text: `The underlying problem is: ${f(0)}` },
    { host: "B", text: `And the core idea in one sentence?` },
    { host: "A", text: `In one sentence: ${f(1)}` },
    { host: "B", text: `Give me a concrete example to land it.` },
    { host: "A", text: `Picture this: ${f(2)} That is where the value shows.` },
    { host: "B", text: `What usually confuses people the first time?` },
    { host: "A", text: `They confuse the tool with the outcome. Also note: ${f(3)}` },
    { host: "B", text: `So what should listeners take away?` },
    { host: "A", text: `That ${title} shines when you cut noise and keep the signal.` },
  ];
  void HOST_A;
}

export function synthesizeScript(input: SynthInput): ScriptResult {
  const facts = pickFacts(input.text, 5);
  const raw =
    input.language === "es"
      ? buildSpanish(input.title, facts, input.style)
      : buildEnglish(input.title, facts, input.style);

  const turns = padIfShort(trimToTarget(raw), input.language, input.style, facts);
  const characterCount = countScriptChars(turns);
  const wordCount = countWords(turns.map((t) => t.text).join(" "));

  return {
    title: input.title.slice(0, 120),
    language: input.language,
    style: input.style,
    turns,
    sourceLabel: input.sourceLabel,
    wordCount,
    characterCount,
    estimatedCredits: estimateTotalCredits(characterCount, input.includeIntro),
    generator: "builtin",
  };
}
