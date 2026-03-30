import { validateAndNormalizeVisualPlan } from "./visual-plan";
import type { EditorOptions } from "./editor-options";
import { sanitizeEditorOptions } from "./editor-options";
import type { SessionKeyword, SessionWord } from "./session-types";
import { safeUploadBasename } from "./safe-upload-name";
import type { VideoEditProps } from "../remotion/VideoEdit";

function parseWords(raw: unknown): SessionWord[] | null {
  if (!Array.isArray(raw)) return null;
  if (raw.length > 250_000) return null;
  const out: SessionWord[] = [];
  for (const w of raw) {
    if (!w || typeof w !== "object") return null;
    const o = w as Record<string, unknown>;
    if (typeof o.text !== "string" || o.text.length > 500) return null;
    if (typeof o.startMs !== "number" || typeof o.endMs !== "number") return null;
    out.push({
      text: o.text,
      startMs: o.startMs,
      endMs: o.endMs,
    });
  }
  return out;
}

function parseKeywords(raw: unknown): SessionKeyword[] | null {
  if (!Array.isArray(raw)) return null;
  if (raw.length > 200) return null;
  const out: SessionKeyword[] = [];
  for (const k of raw) {
    if (!k || typeof k !== "object") return null;
    const o = k as Record<string, unknown>;
    if (typeof o.at !== "number" || typeof o.text !== "string" || o.text.length > 500) return null;
    out.push({ at: Math.round(o.at), text: o.text });
  }
  return out;
}

export type ParseRenderResult =
  | { ok: true; props: VideoEditProps }
  | { ok: false; error: string };

export function parseRenderRequestBody(body: unknown): ParseRenderResult {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Body JSON inválido" };
  }
  const b = body as Record<string, unknown>;

  const videoFile = safeUploadBasename(typeof b.videoFile === "string" ? b.videoFile : "");
  if (!videoFile) {
    return { ok: false, error: "videoFile inválido" };
  }

  const words = parseWords(b.words);
  if (!words) return { ok: false, error: "words inválido" };

  const keywords = parseKeywords(b.keywords);
  if (!keywords) return { ok: false, error: "keywords inválido" };

  const durationMs =
    typeof b.durationMs === "number" && Number.isFinite(b.durationMs) && b.durationMs > 0
      ? Math.min(b.durationMs, 3_600_000)
      : 30_000;

  const visualPlan = validateAndNormalizeVisualPlan(
    b.visualPlan,
    keywords.length,
    durationMs
  );

  const editorOptions: EditorOptions = sanitizeEditorOptions(b.editorOptions, durationMs);

  const props: VideoEditProps = {
    videoFile,
    words,
    keywords,
    durationMs,
    visualPlan,
    editorOptions,
  };

  return { ok: true, props };
}

