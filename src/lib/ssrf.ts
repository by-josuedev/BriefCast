import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const FETCH_TIMEOUT_MS = 8000;
const MAX_BODY_BYTES = 1_500_000;

function ipv4ToInt(ip: string): number {
  const parts = ip.split(".").map((p) => Number(p));
  return (
    ((parts[0]! << 24) >>> 0) +
    ((parts[1]! << 16) >>> 0) +
    ((parts[2]! << 8) >>> 0) +
    (parts[3]! >>> 0)
  );
}

function isPrivateIPv4(ip: string): boolean {
  const n = ipv4ToInt(ip);
  const ranges: Array<[number, number]> = [
    [ipv4ToInt("0.0.0.0"), ipv4ToInt("0.255.255.255")],
    [ipv4ToInt("10.0.0.0"), ipv4ToInt("10.255.255.255")],
    [ipv4ToInt("127.0.0.0"), ipv4ToInt("127.255.255.255")],
    [ipv4ToInt("169.254.0.0"), ipv4ToInt("169.254.255.255")],
    [ipv4ToInt("172.16.0.0"), ipv4ToInt("172.31.255.255")],
    [ipv4ToInt("192.168.0.0"), ipv4ToInt("192.168.255.255")],
    [ipv4ToInt("100.64.0.0"), ipv4ToInt("100.127.255.255")],
  ];
  return ranges.some(([start, end]) => n >= start && n <= end);
}

function isPrivateIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === "::1" || normalized === "::") return true;
  if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true;
  if (normalized.startsWith("fe80")) return true;
  if (normalized.startsWith("::ffff:")) {
    const mapped = normalized.slice(7);
    if (isIP(mapped) === 4) return isPrivateIPv4(mapped);
  }
  return false;
}

export function isBlockedIp(ip: string): boolean {
  const version = isIP(ip);
  if (version === 4) return isPrivateIPv4(ip);
  if (version === 6) return isPrivateIPv6(ip);
  return true;
}

export async function assertSafeUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("URL inválida.");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Solo se permiten URLs http o https.");
  }

  if (url.username || url.password) {
    throw new Error("Credenciales en URL no permitidas.");
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  if (!hostname || hostname === "localhost" || hostname.endsWith(".local")) {
    throw new Error("Host no permitido.");
  }

  const literal = isIP(hostname);
  if (literal) {
    if (isBlockedIp(hostname)) {
      throw new Error("Dirección IP privada o de metadatos bloqueada.");
    }
    return url;
  }

  let addresses: Array<{ address: string }>;
  try {
    addresses = await lookup(hostname, { all: true, verbatim: true });
  } catch {
    throw new Error("No se pudo resolver el host.");
  }

  if (!addresses.length) {
    throw new Error("No se pudo resolver el host.");
  }

  for (const { address } of addresses) {
    if (isBlockedIp(address)) {
      throw new Error("El host resuelve a una IP privada o de metadatos.");
    }
  }

  return url;
}

export async function safeFetch(
  rawUrl: string,
  init?: RequestInit,
): Promise<Response> {
  const url = await assertSafeUrl(rawUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url.toString(), {
      ...init,
      redirect: "manual",
      signal: controller.signal,
      headers: {
        "User-Agent": "BriefCastBot/1.0 (+https://briefcast.local)",
        Accept: "text/html,text/plain,application/json;q=0.9,*/*;q=0.8",
        ...(init?.headers ?? {}),
      },
    });

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      if (!location) throw new Error("Redirección sin destino.");
      const next = new URL(location, url).toString();
      await assertSafeUrl(next);
      return safeFetch(next, init);
    }

    const length = response.headers.get("content-length");
    if (length && Number(length) > MAX_BODY_BYTES) {
      throw new Error("La respuesta supera el tamaño máximo permitido.");
    }

    return response;
  } finally {
    clearTimeout(timer);
  }
}

export async function readBodyCapped(
  response: Response,
  maxBytes = MAX_BODY_BYTES,
): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) {
    const text = await response.text();
    if (text.length > maxBytes) {
      throw new Error("La respuesta supera el tamaño máximo permitido.");
    }
    return text;
  }

  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > maxBytes) {
      reader.cancel().catch(() => undefined);
      throw new Error("La respuesta supera el tamaño máximo permitido.");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}
