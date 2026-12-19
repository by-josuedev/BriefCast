export const QUICK_EXAMPLES = {
  github: {
    mode: "url" as const,
    url: "https://github.com/vercel/next.js",
    notes: "",
    label: "Repo GitHub",
    hint: "vercel/next.js",
  },
  article: {
    mode: "url" as const,
    url: "https://elevenlabs.io/blog/meet-flash",
    notes: "",
    label: "Artículo tech",
    hint: "ElevenLabs Flash",
  },
  notes: {
    mode: "notes" as const,
    url: "",
    notes:
      "Tema: cómo un equipo pequeño puede publicar demos de audio con presupuesto limitado.\n\nPuntos clave:\n- Usar un modelo TTS de baja latencia y bajo coste por carácter.\n- Separar generación de guion (gratis) de síntesis de audio (créditos).\n- Cachear el jingle intro para no gastar Sound Effects en cada episodio.\n- Ofrecer modo demo con episodios de muestra antes de configurar la API key.\n- Mantener episodios de unos dos minutos con dos anfitriones y turnos cortos.",
    label: "Notas crudas",
    hint: "Presupuesto de audio",
  },
} as const;
