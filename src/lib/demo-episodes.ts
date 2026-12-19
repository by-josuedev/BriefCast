import type { EpisodeMeta } from "./types";

export const DEMO_EPISODES: EpisodeMeta[] = [
  {
    id: "demo-github-next",
    title: "Next.js App Router en dos minutos",
    language: "es",
    style: "tech",
    sourceLabel: "GitHub · vercel/next.js",
    createdAt: "2026-03-18T10:00:00.000Z",
    durationEstimateSec: 118,
    characterCount: 1680,
    creditsUsed: 0,
    includeIntro: true,
    demo: true,
    turns: [
      {
        host: "A",
        text: "Hoy abrimos Next.js. En dos minutos: App Router, Server Components y qué probar primero.",
      },
      {
        host: "B",
        text: "Vamos directos. El núcleo es renderizar cerca de los datos y enviar menos JavaScript al cliente.",
      },
      {
        host: "A",
        text: "Exacto. Con App Router defines rutas en carpetas y decides qué corre en servidor o en cliente.",
      },
      {
        host: "B",
        text: "¿Y el trade-off? Porque siempre hay uno.",
      },
      {
        host: "A",
        text: "Complejidad versus control. Ganas rendimiento, pero debes pensar límites de servidor y caché.",
      },
      {
        host: "B",
        text: "Para alguien técnico, ¿cuál es el primer experimento útil?",
      },
      {
        host: "A",
        text: "Crea una página server-first, añade un Client Component solo donde haga falta interactividad.",
      },
      {
        host: "B",
        text: "Señales de que funciona: menos bundle, datos frescos y navegación más estable.",
      },
      {
        host: "A",
        text: "Si además documentas esa decisión, el equipo no pierde el hilo entre rutas.",
      },
      {
        host: "B",
        text: "Cierre: Next.js brilla cuando necesitas velocidad de producto sin renunciar a claridad.",
      },
    ],
  },
  {
    id: "demo-article-ai",
    title: "Por qué Flash v2.5 cambia el ritmo del audio",
    language: "es",
    style: "divulgativo",
    sourceLabel: "Artículo · ElevenLabs Flash",
    createdAt: "2026-03-18T11:00:00.000Z",
    durationEstimateSec: 112,
    characterCount: 1590,
    creditsUsed: 0,
    includeIntro: false,
    demo: true,
    turns: [
      {
        host: "A",
        text: "Vamos con Flash v2.5. Te lo cuento fácil: voz rápida, muchas lenguas, poco crédito por carácter.",
      },
      {
        host: "B",
        text: "Empieza por el problema. ¿Qué intenta resolver?",
      },
      {
        host: "A",
        text: "El problema es la latencia. Si esperas demasiado, el podcast o el agente se siente lento.",
      },
      {
        host: "B",
        text: "Y la idea central, ¿cómo se entiende en una frase?",
      },
      {
        host: "A",
        text: "En una frase: genera habla usable en alrededor de setenta y cinco milisegundos.",
      },
      {
        host: "B",
        text: "Dame un ejemplo concreto para aterrizarlo.",
      },
      {
        host: "A",
        text: "Imagina un mini episodio de dos anfitriones: cada turno se sintetiza al momento y el ritmo se mantiene.",
      },
      {
        host: "B",
        text: "¿Qué suele confundir a la gente la primera vez?",
      },
      {
        host: "A",
        text: "Confunden velocidad con pérdida de naturalidad. Flash equilibra ambos para demos y productos en vivo.",
      },
      {
        host: "B",
        text: "Entonces, ¿qué te llevas de este episodio?",
      },
      {
        host: "A",
        text: "Que Flash v2.5 brilla cuando reduces ruido y te quedas con la señal: voz clara, coste contenido.",
      },
    ],
  },
];

export function getDemoEpisode(id: string): EpisodeMeta | undefined {
  return DEMO_EPISODES.find((e) => e.id === id);
}
