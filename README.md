# BriefCast

Mini podcast generator for the ElevenCreative Build Night.

Paste a GitHub repo URL, a public article, or notes. BriefCast writes a 2-host script (0 ElevenLabs credits), then synthesizes a ~2-minute MP3 with ElevenLabs Flash TTS and an optional cached sound-effect intro.

## Setup

1. Copy `.env.example` to `.env.local`.
2. Set `ELEVENLABS_API_KEY` on the server only. Never expose it as `NEXT_PUBLIC_*`.
3. Optional: set `OPENAI_API_KEY` to enrich scripts. Without it, the built-in synthesizer is used.
4. Install dependencies and start the app:

```bash
npm install
npm run dev
```

Without `ELEVENLABS_API_KEY`, the app runs in **Demo Mode** with two sample episodes.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `ELEVENLABS_API_KEY` | For live TTS | Server-only ElevenLabs API key used for Flash TTS synthesis. |
| `OPENAI_API_KEY` | No | Optional. Enriches generated scripts; otherwise the built-in synthesizer is used. |

## Scripts

- `npm run dev` – local development
- `npm run build` – production build
- `npm start` – production server
- `npm run lint` – ESLint
