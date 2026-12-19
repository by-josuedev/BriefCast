import { parse } from "node-html-parser";
import { readBodyCapped, safeFetch } from "./ssrf";

export interface ExtractedSource {
  title: string;
  text: string;
  sourceLabel: string;
  kind: "github" | "article" | "notes";
}

function cleanWhitespace(value: string): string {
  return value
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function stripMarkdown(md: string): string {
  return cleanWhitespace(
    md
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/`[^`]+`/g, " ")
      .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
      .replace(/\[[^\]]*\]\([^)]+\)/g, "$1")
      .replace(/^#{1,6}\s+/gm, "")
      .replace(/[*_~>|-]+/g, " ")
      .replace(/^\s*[-*+]\s+/gm, "")
      .replace(/^\s*\d+\.\s+/gm, ""),
  );
}

function parseGithubUrl(url: string): { owner: string; repo: string } | null {
  try {
    const u = new URL(url);
    if (!/(^|\.)github\.com$/i.test(u.hostname)) return null;
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts.length < 2) return null;
    return { owner: parts[0]!, repo: parts[1]!.replace(/\.git$/, "") };
  } catch {
    return null;
  }
}

async function extractGithub(url: string): Promise<ExtractedSource> {
  const parsed = parseGithubUrl(url);
  if (!parsed) throw new Error("URL de GitHub no válida.");

  const metaRes = await safeFetch(
    `https://api.github.com/repos/${parsed.owner}/${parsed.repo}`,
    {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    },
  );
  if (!metaRes.ok) {
    throw new Error("No se pudo leer el repositorio de GitHub.");
  }
  const meta = JSON.parse(await readBodyCapped(metaRes)) as {
    full_name?: string;
    description?: string | null;
    default_branch?: string;
    language?: string | null;
    stargazers_count?: number;
    topics?: string[];
  };

  const branch = meta.default_branch || "main";
  let readme = "";
  try {
    const readmeRes = await safeFetch(
      `https://raw.githubusercontent.com/${parsed.owner}/${parsed.repo}/${branch}/README.md`,
    );
    if (readmeRes.ok) {
      readme = stripMarkdown(await readBodyCapped(readmeRes));
    }
  } catch {
    readme = "";
  }

  const title = meta.full_name || `${parsed.owner}/${parsed.repo}`;
  const bits = [
    meta.description || "",
    meta.language ? `Lenguaje principal: ${meta.language}.` : "",
    typeof meta.stargazers_count === "number"
      ? `Estrellas: ${meta.stargazers_count}.`
      : "",
    meta.topics?.length ? `Temas: ${meta.topics.slice(0, 8).join(", ")}.` : "",
    readme.slice(0, 6000),
  ]
    .filter(Boolean)
    .join("\n\n");

  return {
    title,
    text: cleanWhitespace(bits).slice(0, 8000),
    sourceLabel: `GitHub · ${title}`,
    kind: "github",
  };
}

function extractReadableFromHtml(html: string, url: string): ExtractedSource {
  const root = parse(html);
  root
    .querySelectorAll("script, style, noscript, svg, iframe, nav, footer, header, form")
    .forEach((el) => el.remove());

  const title =
    root.querySelector("meta[property='og:title']")?.getAttribute("content") ||
    root.querySelector("title")?.text ||
    new URL(url).hostname;

  const article =
    root.querySelector("article") ||
    root.querySelector("main") ||
    root.querySelector("[role='main']") ||
    root.querySelector("body");

  const paragraphs = (article || root)
    .querySelectorAll("p, h1, h2, h3, li")
    .map((el) => cleanWhitespace(el.text))
    .filter((t) => t.length > 40);

  const text = cleanWhitespace(
    paragraphs.length
      ? paragraphs.join("\n\n")
      : (article || root).text,
  ).slice(0, 8000);

  if (text.length < 80) {
    throw new Error("No se encontró texto legible en la página.");
  }

  return {
    title: cleanWhitespace(title).slice(0, 160),
    text,
    sourceLabel: `Artículo · ${cleanWhitespace(title).slice(0, 80)}`,
    kind: "article",
  };
}

export async function extractFromUrl(url: string): Promise<ExtractedSource> {
  if (parseGithubUrl(url)) {
    return extractGithub(url);
  }

  const response = await safeFetch(url);
  if (!response.ok) {
    throw new Error(`No se pudo descargar la URL (${response.status}).`);
  }
  const html = await readBodyCapped(response);
  return extractReadableFromHtml(html, url);
}

export function extractFromNotes(notes: string, titleHint?: string): ExtractedSource {
  const text = cleanWhitespace(notes).slice(0, 8000);
  if (text.length < 20) {
    throw new Error("Las notas son demasiado cortas.");
  }
  const firstLine = text.split("\n").find((l) => l.trim()) || "Notas";
  return {
    title: (titleHint || firstLine).slice(0, 120),
    text,
    sourceLabel: "Notas / tema",
    kind: "notes",
  };
}
