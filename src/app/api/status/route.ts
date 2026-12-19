import { connection, NextResponse } from "next/server";
import {
  HOST_A_VOICE_ID,
  HOST_B_VOICE_ID,
  isLiveMode,
} from "@/lib/elevenlabs";
import type { StatusResponse } from "@/lib/types";

export async function GET() {
  await connection();
  const payload: StatusResponse = {
    mode: isLiveMode() ? "live" : "demo",
    hasOpenAI: Boolean(process.env.OPENAI_API_KEY?.trim()),
    voices: {
      hostA: HOST_A_VOICE_ID,
      hostB: HOST_B_VOICE_ID,
    },
  };
  return NextResponse.json(payload, {
    headers: { "Cache-Control": "no-store" },
  });
}
