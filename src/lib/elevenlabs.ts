import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import { SOUND_EFFECT_CREDITS } from "./credits";

export const TTS_MODEL = "eleven_flash_v2_5";
export const HOST_A_VOICE_ID = "JBFqnCBsd6RMkjVDRZzb"; // George
export const HOST_B_VOICE_ID = "EXAVITQu4vr4xnSDxMaL"; // Sarah

const INTRO_CACHE_DIR = join(tmpdir(), "briefcast-intro-cache");
const INTRO_CACHE_FILE = join(INTRO_CACHE_DIR, "intro-sting.mp3");

export function getElevenLabsApiKey(): string | null {
  const key = process.env.ELEVENLABS_API_KEY?.trim();
  return key ? key : null;
}

export function isLiveMode(): boolean {
  return Boolean(getElevenLabsApiKey());
}

function getClient(): ElevenLabsClient {
  const apiKey = getElevenLabsApiKey();
  if (!apiKey) {
    throw new Error("ELEVENLABS_API_KEY no configurada.");
  }
  return new ElevenLabsClient({ apiKey });
}

async function streamToBuffer(
  stream: ReadableStream<Uint8Array> | AsyncIterable<Uint8Array> | Buffer,
): Promise<Buffer> {
  if (Buffer.isBuffer(stream)) return stream;
  if (stream && typeof (stream as ReadableStream<Uint8Array>).getReader === "function") {
    const reader = (stream as ReadableStream<Uint8Array>).getReader();
    const chunks: Uint8Array[] = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) chunks.push(value);
    }
    return Buffer.concat(chunks);
  }
  const chunks: Uint8Array[] = [];
  for await (const chunk of stream as AsyncIterable<Uint8Array>) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export async function synthesizeSpeech(
  text: string,
  voiceId: string,
): Promise<Buffer> {
  const client = getClient();
  const audio = await client.textToSpeech.convert(voiceId, {
    text,
    modelId: TTS_MODEL,
    voiceSettings: {
      stability: 0.45,
      similarityBoost: 0.75,
      style: 0.25,
      useSpeakerBoost: true,
    },
  });
  return streamToBuffer(audio as ReadableStream<Uint8Array> | AsyncIterable<Uint8Array>);
}

export async function getOrCreateIntroSting(): Promise<{
  audio: Buffer;
  credits: number;
  cached: boolean;
}> {
  try {
    const cached = await readFile(INTRO_CACHE_FILE);
    if (cached.byteLength > 0) {
      return { audio: cached, credits: 0, cached: true };
    }
  } catch {
    // cache miss
  }

  const client = getClient();
  const audioStream = await client.textToSoundEffects.convert({
    text: "Short warm podcast intro sting, soft analog synth pluck with gentle radio whoosh, clean and brief, no vocals",
    durationSeconds: 3,
    promptInfluence: 0.4,
  });
  const audio = await streamToBuffer(
    audioStream as ReadableStream<Uint8Array> | AsyncIterable<Uint8Array>,
  );
  await mkdir(INTRO_CACHE_DIR, { recursive: true });
  await writeFile(INTRO_CACHE_FILE, audio);
  return { audio, credits: SOUND_EFFECT_CREDITS, cached: false };
}

export function voiceForHost(host: "A" | "B"): string {
  return host === "A" ? HOST_A_VOICE_ID : HOST_B_VOICE_ID;
}
