/**
 * Opções manuais pós-processamento (editor + Remotion).
 * Sem dependências Node-only para import no cliente.
 */

import type { KeywordAnimationId } from "./visual-plan";
import { KEYWORD_ANIMATIONS } from "./visual-plan";

export type ExtraOverlay = {
  id: string;
  atMs: number;
  text: string;
  animation: KeywordAnimationId;
  accentColor?: string;
};

export type EditorOptions = {
  showCaptions: boolean;
  showKeywordBubbles: boolean;
  showProgressBar: boolean;
  captionTextColor: string;
  captionBgColor: string;
  /** Caixa / blur por detrás do texto da legenda */
  captionShowBackground: boolean;
  /** Máx. palavras por linha (dentro da frase atual) */
  captionWordsPerLine: number;
  /** Máx. linhas visíveis de uma vez */
  captionMaxLines: number;
  /** Overlays animados pedagógicos (dynamicInserts do plano visual) */
  showDynamicInserts: boolean;
  extraAnimations: ExtraOverlay[];
};

export const DEFAULT_EDITOR_OPTIONS: EditorOptions = {
  showCaptions: true,
  showKeywordBubbles: true,
  showProgressBar: true,
  captionTextColor: "#ffffff",
  captionBgColor: "#0a0a0a",
  captionShowBackground: true,
  captionWordsPerLine: 6,
  captionMaxLines: 1,
  showDynamicInserts: true,
  extraAnimations: [],
};

function clampInt(n: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

const HEX6 = /^#[0-9A-Fa-f]{6}$/;
const HEX3 = /^#[0-9A-Fa-f]{3}$/;

export function normalizeHex6(input: string, fallback: string): string {
  const t = input.trim();
  if (HEX6.test(t)) return t;
  if (HEX3.test(t)) {
    const h = t.slice(1);
    return `#${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`;
  }
  return fallback;
}

function isAnim(s: string): s is KeywordAnimationId {
  return (KEYWORD_ANIMATIONS as readonly string[]).includes(s);
}

export function sanitizeExtraAnimations(raw: unknown, durationMs: number, max = 24): ExtraOverlay[] {
  if (!Array.isArray(raw)) return [];
  const out: ExtraOverlay[] = [];
  const dur = Math.max(1000, durationMs);
  for (const item of raw) {
    if (out.length >= max) break;
    if (!item || typeof item !== "object") continue;
    const o = item as Record<string, unknown>;
    const id =
      typeof o.id === "string" && o.id.trim()
        ? o.id.trim().slice(0, 64)
        : `extra-${out.length}`;
    const atMs = typeof o.atMs === "number" && Number.isFinite(o.atMs) ? Math.max(0, Math.min(dur, o.atMs)) : 0;
    const text = typeof o.text === "string" ? o.text.trim().slice(0, 120) : "";
    if (!text) continue;
    const animation = typeof o.animation === "string" && isAnim(o.animation) ? o.animation : "spring-pop";
    const accent =
      typeof o.accentColor === "string" && (HEX6.test(o.accentColor) || HEX3.test(o.accentColor))
        ? normalizeHex6(o.accentColor, "#ffffff")
        : undefined;
    out.push(accent ? { id, atMs, text, animation, accentColor: accent } : { id, atMs, text, animation });
  }
  return out;
}

export function sanitizeEditorOptions(raw: unknown, durationMs: number): EditorOptions {
  const d = DEFAULT_EDITOR_OPTIONS;
  if (!raw || typeof raw !== "object") return { ...d, extraAnimations: [] };
  const o = raw as Record<string, unknown>;
  return {
    showCaptions: o.showCaptions !== false,
    showKeywordBubbles: o.showKeywordBubbles !== false,
    showProgressBar: o.showProgressBar !== false,
    captionTextColor: normalizeHex6(
      typeof o.captionTextColor === "string" ? o.captionTextColor : d.captionTextColor,
      d.captionTextColor
    ),
    captionBgColor: normalizeHex6(
      typeof o.captionBgColor === "string" ? o.captionBgColor : d.captionBgColor,
      d.captionBgColor
    ),
    captionShowBackground: o.captionShowBackground !== false,
    captionWordsPerLine: clampInt(
      typeof o.captionWordsPerLine === "number" ? o.captionWordsPerLine : d.captionWordsPerLine,
      1,
      12,
      d.captionWordsPerLine
    ),
    captionMaxLines: clampInt(
      typeof o.captionMaxLines === "number" ? o.captionMaxLines : d.captionMaxLines,
      1,
      5,
      d.captionMaxLines
    ),
    showDynamicInserts: o.showDynamicInserts !== false,
    extraAnimations: sanitizeExtraAnimations(o.extraAnimations, durationMs),
  };
}
