/**
 * Structured "director" plan consumed by Remotion.
 * Must stay free of Node-only imports (bundled in Remotion).
 */

export const KEYWORD_ANIMATIONS = [
  "spring-pop",
  "bounce",
  "slide-up",
  "fade",
  "pulse",
  "shake",
] as const;

export type KeywordAnimationId = (typeof KEYWORD_ANIMATIONS)[number];

export type KeywordEffectPlan = {
  animation: KeywordAnimationId;
  /** #RRGGBB or #RGB */
  accentColor?: string;
  /** Mini definição / glossário sob a bolha (opcional) */
  glossaryLine?: string;
};

/** Categorias de inserts criativos — guia para produção / Remotion (conteúdo variado por vídeo). */
export const INSERT_CATEGORIES = [
  "text-glossary",
  "text-sequence",
  "screen-placeholder",
  "motion-metaphor",
  "compare-split",
  "emotional-anchor",
  "other",
] as const;

export type InsertCategory = (typeof INSERT_CATEGORIES)[number];

/** Ideia de insert pedagógico: conselho + como executar no Remotion ou em pós-produção. */
export type CreativeInsert = {
  category: InsertCategory;
  /** Instante sugerido no vídeo (ms), se aplicável */
  anchorMs?: number;
  /** Trecho da fala que dispara o insert */
  anchorPhrase?: string;
  title: string;
  /** O que mostrar e porquê (pedagógico, dinâmico) */
  description: string;
  /** Como mapear no player: overlays existentes, camadas, motion, B-roll, etc. */
  remotionHint: string;
  suggestedDurationMs?: number;
};

/**
 * Inserts pedagógicos renderizados no Remotion (título + explicação + animação).
 * Distintos de creativeInserts (roteiro textual no painel).
 */
export const DYNAMIC_INSERT_LAYOUTS = [
  "card-mid",
  "strip-lower",
  "corner-chip",
  "focus-fill",
  "split-hint",
  /** Frames de referência (estilo “capa” / explicativo — reutilizáveis) */
  "frame-paper-sketch",
  "frame-neon-brand",
  "frame-tech-grid",
  "frame-stack-hook",
  "frame-comparison-row",
  "frame-timeline-mini",
] as const;

export type DynamicInsertLayout = (typeof DYNAMIC_INSERT_LAYOUTS)[number];

/** Comparação lado a lado (ex.: valores + etiquetas) */
export type DynamicInsertComparison = {
  leftValue: string;
  leftLabel: string;
  rightValue: string;
  rightLabel: string;
};

/** Um passo na mini-timeline (rótulo curto + legenda) */
export type DynamicInsertTimelineItem = {
  caption: string;
  label: string;
};

export const DYNAMIC_INSERT_ENTRANCES = [
  "spring-pop",
  "slide-up",
  "slide-left",
  "slide-right",
  "fade-zoom",
  "soft-rise",
] as const;

export type DynamicInsertEntrance = (typeof DYNAMIC_INSERT_ENTRANCES)[number];

export type DynamicInsert = {
  atMs: number;
  durationMs: number;
  layout: DynamicInsertLayout;
  entrance: DynamicInsertEntrance;
  /** Gancho curto (termo, ideia-chave) */
  title: string;
  /** Explicação para melhor compreensão (opcional mas recomendado) */
  subtitle?: string;
  accentColor?: string;
  /** Linhas empilhadas (ex.: decomposição tipo “pneu / custo total”) */
  bodyLines?: string[];
  comparison?: DynamicInsertComparison;
  /** 2–4 marcos (anos / fases) */
  timelineItems?: DynamicInsertTimelineItem[];
  /** Linha de rodapé (ex.: conclusão em destaque) */
  footerLine?: string;
  /** Texto pequeno acima do título (ex.: “IMERSÃO”) */
  kicker?: string;
  /** Um emoji ou símbolo no círculo do stack-hook */
  iconEmoji?: string;
};

/** Overlays complementares (gerados após keywords) — safe zone vertical. */
export const COMPLEMENTARY_OVERLAY_KINDS = [
  "lower-third",
  "sticker-tr",
  "sticker-tl",
  "callout-right",
  "title-banner",
] as const;

export type ComplementaryOverlayKind = (typeof COMPLEMENTARY_OVERLAY_KINDS)[number];

export type ComplementaryOverlay = {
  atMs: number;
  durationMs: number;
  kind: ComplementaryOverlayKind;
  text: string;
  subtext?: string;
  accentColor?: string;
};

export type VisualPlan = {
  version: 1;
  /** Breve descrição do clima visual (opcional, debug) */
  mood?: string;
  captionStyle: "default" | "bold" | "minimal";
  videoMotion: "none" | "subtle" | "medium";
  vignette: "light" | "medium" | "heavy";
  progressBar: "default" | "thick" | "hidden";
  keywordEffects: KeywordEffectPlan[];
  /** Animações extra além das bolhas de keyword (lower-thirds, stickers, etc.) */
  complementaryOverlays: ComplementaryOverlay[];
  /** Roteiro de inserts: conselhos e descrições para enriquecer o vídeo (não é cópia fixa de um template). */
  creativeInserts: CreativeInsert[];
  /** Inserts animados no vídeo (título + subtítulo) para reforço pedagógico. */
  dynamicInserts: DynamicInsert[];
};

const ANIM_SET = new Set<string>(KEYWORD_ANIMATIONS);
const OVERLAY_KIND_SET = new Set<string>(COMPLEMENTARY_OVERLAY_KINDS);
const INSERT_CAT_SET = new Set<string>(INSERT_CATEGORIES);
const DYNAMIC_LAYOUT_SET = new Set<string>(DYNAMIC_INSERT_LAYOUTS);
const DYNAMIC_ENTRANCE_SET = new Set<string>(DYNAMIC_INSERT_ENTRANCES);

function isKeywordAnimationId(s: string): s is KeywordAnimationId {
  return ANIM_SET.has(s);
}

function isOverlayKind(s: string): s is ComplementaryOverlayKind {
  return OVERLAY_KIND_SET.has(s);
}

function pickDynamicLayout(s: unknown): DynamicInsertLayout {
  if (typeof s === "string" && DYNAMIC_LAYOUT_SET.has(s)) return s as DynamicInsertLayout;
  return "card-mid";
}

function pickDynamicEntrance(s: unknown): DynamicInsertEntrance {
  if (typeof s === "string" && DYNAMIC_ENTRANCE_SET.has(s)) return s as DynamicInsertEntrance;
  return "soft-rise";
}

function pickInsertCategory(s: unknown): InsertCategory {
  if (typeof s === "string" && INSERT_CAT_SET.has(s)) return s as InsertCategory;
  return "other";
}

function parseGlossaryLine(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const t = raw.trim().slice(0, 140);
  return t.length ? t : undefined;
}

function normalizeHexColor(s: unknown): string | undefined {
  if (typeof s !== "string") return undefined;
  const t = s.trim();
  if (/^#[0-9A-Fa-f]{3}$/.test(t) || /^#[0-9A-Fa-f]{6}$/.test(t)) return t;
  return undefined;
}

function pickCaptionStyle(s: unknown): VisualPlan["captionStyle"] {
  if (s === "bold" || s === "minimal" || s === "default") return s;
  return "default";
}

function pickVideoMotion(s: unknown): VisualPlan["videoMotion"] {
  if (s === "none" || s === "subtle" || s === "medium") return s;
  return "subtle";
}

function pickVignette(s: unknown): VisualPlan["vignette"] {
  if (s === "light" || s === "medium" || s === "heavy") return s;
  return "medium";
}

function pickProgressBar(s: unknown): VisualPlan["progressBar"] {
  if (s === "default" || s === "thick" || s === "hidden") return s;
  return "default";
}

const DEFAULT_EFFECT: KeywordEffectPlan = { animation: "spring-pop" };

function parseComplementaryOverlays(
  raw: unknown,
  videoDurationMs: number
): ComplementaryOverlay[] {
  if (!Array.isArray(raw)) return [];
  const maxItems = 10;
  const dur = Math.max(5000, videoDurationMs);
  const out: ComplementaryOverlay[] = [];

  for (const item of raw) {
    if (out.length >= maxItems) break;
    if (!item || typeof item !== "object") continue;
    const o = item as Record<string, unknown>;
    const atMs =
      typeof o.atMs === "number" && Number.isFinite(o.atMs)
        ? Math.max(0, Math.min(dur, o.atMs))
        : 0;
    let durationMs =
      typeof o.durationMs === "number" && Number.isFinite(o.durationMs)
        ? o.durationMs
        : 2200;
    durationMs = Math.max(700, Math.min(4200, durationMs));
    if (atMs + durationMs > dur + 500) {
      durationMs = Math.max(700, Math.min(durationMs, dur - atMs + 300));
    }

    const kind =
      typeof o.kind === "string" && isOverlayKind(o.kind) ? o.kind : "lower-third";
    const text =
      typeof o.text === "string" ? o.text.trim().slice(0, 100) : "";
    if (!text) continue;

    const subtext =
      typeof o.subtext === "string" ? o.subtext.trim().slice(0, 80) : undefined;
    const accentColor = normalizeHexColor(o.accentColor);

    out.push(
      accentColor
        ? { atMs, durationMs, kind, text, subtext, accentColor }
        : { atMs, durationMs, kind, text, ...(subtext ? { subtext } : {}) }
    );
  }
  return out;
}

function parseCreativeInserts(raw: unknown, videoDurationMs: number): CreativeInsert[] {
  if (!Array.isArray(raw)) return [];
  const maxItems = 14;
  const dur = Math.max(3000, videoDurationMs);
  const out: CreativeInsert[] = [];

  for (const item of raw) {
    if (out.length >= maxItems) break;
    if (!item || typeof item !== "object") continue;
    const o = item as Record<string, unknown>;
    const title = typeof o.title === "string" ? o.title.trim().slice(0, 100) : "";
    const description =
      typeof o.description === "string" ? o.description.trim().slice(0, 600) : "";
    const remotionHint =
      typeof o.remotionHint === "string" ? o.remotionHint.trim().slice(0, 500) : "";
    if (!title || !description || !remotionHint) continue;

    let anchorMs: number | undefined;
    if (typeof o.anchorMs === "number" && Number.isFinite(o.anchorMs)) {
      anchorMs = Math.max(0, Math.min(dur, Math.round(o.anchorMs)));
    }
    const anchorPhrase =
      typeof o.anchorPhrase === "string" ? o.anchorPhrase.trim().slice(0, 140) : undefined;

    let suggestedDurationMs: number | undefined;
    if (typeof o.suggestedDurationMs === "number" && Number.isFinite(o.suggestedDurationMs)) {
      suggestedDurationMs = Math.max(400, Math.min(8000, Math.round(o.suggestedDurationMs)));
    }

    out.push({
      category: pickInsertCategory(o.category),
      title,
      description,
      remotionHint,
      ...(anchorMs !== undefined ? { anchorMs } : {}),
      ...(anchorPhrase ? { anchorPhrase } : {}),
      ...(suggestedDurationMs !== undefined ? { suggestedDurationMs } : {}),
    });
  }
  return out;
}

function parseBodyLines(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const lines: string[] = [];
  for (const x of raw) {
    if (lines.length >= 6) break;
    if (typeof x === "string") {
      const t = x.trim().slice(0, 90);
      if (t) lines.push(t);
    }
  }
  return lines.length ? lines : undefined;
}

function parseDynamicComparison(raw: unknown): DynamicInsertComparison | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const o = raw as Record<string, unknown>;
  const leftValue = typeof o.leftValue === "string" ? o.leftValue.trim().slice(0, 44) : "";
  const leftLabel = typeof o.leftLabel === "string" ? o.leftLabel.trim().slice(0, 36) : "";
  const rightValue = typeof o.rightValue === "string" ? o.rightValue.trim().slice(0, 44) : "";
  const rightLabel = typeof o.rightLabel === "string" ? o.rightLabel.trim().slice(0, 36) : "";
  if (!leftValue || !leftLabel || !rightValue || !rightLabel) return undefined;
  return { leftValue, leftLabel, rightValue, rightLabel };
}

function parseTimelineItems(raw: unknown): DynamicInsertTimelineItem[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const items: DynamicInsertTimelineItem[] = [];
  for (const x of raw) {
    if (items.length >= 4) break;
    if (!x || typeof x !== "object") continue;
    const t = x as Record<string, unknown>;
    const caption = typeof t.caption === "string" ? t.caption.trim().slice(0, 22) : "";
    const label = typeof t.label === "string" ? t.label.trim().slice(0, 48) : "";
    if (caption && label) items.push({ caption, label });
  }
  return items.length >= 2 ? items : undefined;
}

function parseDynamicInserts(raw: unknown, videoDurationMs: number): DynamicInsert[] {
  if (!Array.isArray(raw)) return [];
  const maxItems = 12;
  const dur = Math.max(5000, videoDurationMs);
  const out: DynamicInsert[] = [];

  for (const item of raw) {
    if (out.length >= maxItems) break;
    if (!item || typeof item !== "object") continue;
    const o = item as Record<string, unknown>;
    const atMs =
      typeof o.atMs === "number" && Number.isFinite(o.atMs)
        ? Math.max(0, Math.min(dur, o.atMs))
        : 0;
    let durationMs =
      typeof o.durationMs === "number" && Number.isFinite(o.durationMs)
        ? o.durationMs
        : 2400;
    durationMs = Math.max(650, Math.min(5200, durationMs));
    if (atMs + durationMs > dur + 400) {
      durationMs = Math.max(650, Math.min(durationMs, dur - atMs + 250));
    }

    const title = typeof o.title === "string" ? o.title.trim().slice(0, 90) : "";
    if (!title) continue;

    const subtitleFromSubtitle =
      typeof o.subtitle === "string" ? o.subtitle.trim().slice(0, 160) : "";
    const subtitleFromSubtext =
      typeof o.subtext === "string" ? o.subtext.trim().slice(0, 160) : "";
    const subtitlePick = subtitleFromSubtitle || subtitleFromSubtext;
    const subtitle = subtitlePick.length > 0 ? subtitlePick.trim() : undefined;

    const layout = pickDynamicLayout(o.layout);
    const entrance = pickDynamicEntrance(o.entrance);
    const accentColor = normalizeHexColor(o.accentColor);
    const bodyLines = parseBodyLines(o.bodyLines);
    const comparison = parseDynamicComparison(o.comparison);
    const timelineItems = parseTimelineItems(o.timelineItems);
    const footerLine =
      typeof o.footerLine === "string" && o.footerLine.trim()
        ? o.footerLine.trim().slice(0, 100)
        : undefined;
    const kicker =
      typeof o.kicker === "string" && o.kicker.trim()
        ? o.kicker.trim().slice(0, 48)
        : undefined;
    const iconEmoji =
      typeof o.iconEmoji === "string" && o.iconEmoji.trim()
        ? o.iconEmoji.trim().slice(0, 8)
        : undefined;

    out.push({
      atMs,
      durationMs,
      layout,
      entrance,
      title,
      ...(subtitle ? { subtitle } : {}),
      ...(accentColor ? { accentColor } : {}),
      ...(bodyLines ? { bodyLines } : {}),
      ...(comparison ? { comparison } : {}),
      ...(timelineItems ? { timelineItems } : {}),
      ...(footerLine ? { footerLine } : {}),
      ...(kicker ? { kicker } : {}),
      ...(iconEmoji ? { iconEmoji } : {}),
    });
  }
  return out;
}

export function buildDefaultVisualPlan(keywordCount: number): VisualPlan {
  return {
    version: 1,
    captionStyle: "default",
    videoMotion: "subtle",
    vignette: "medium",
    progressBar: "default",
    keywordEffects: Array.from({ length: keywordCount }, () => ({ ...DEFAULT_EFFECT })),
    complementaryOverlays: [],
    creativeInserts: [],
    dynamicInserts: [],
  };
}

/**
 * Parse LLM / JSON output and align keywordEffects length with keyword count.
 */
export function validateAndNormalizeVisualPlan(
  raw: unknown,
  keywordCount: number,
  videoDurationMs = 120_000
): VisualPlan {
  const base = buildDefaultVisualPlan(keywordCount);

  if (!raw || typeof raw !== "object") return base;

  const o = raw as Record<string, unknown>;

  const mood = typeof o.mood === "string" ? o.mood.slice(0, 120) : undefined;

  const captionStyle = pickCaptionStyle(o.captionStyle);
  const videoMotion = pickVideoMotion(o.videoMotion);
  const vignette = pickVignette(o.vignette);
  const progressBar = pickProgressBar(o.progressBar);

  const effects: KeywordEffectPlan[] = [];
  const arr = Array.isArray(o.keywordEffects) ? o.keywordEffects : [];

  for (let i = 0; i < keywordCount; i++) {
    const item = arr[i];
    if (item && typeof item === "object") {
      const e = item as Record<string, unknown>;
      const anim =
        typeof e.animation === "string" && isKeywordAnimationId(e.animation)
          ? e.animation
          : DEFAULT_EFFECT.animation;
      const accentColor = normalizeHexColor(e.accentColor);
      const glossaryLine = parseGlossaryLine(e.glossaryLine);
      const baseEff: KeywordEffectPlan = accentColor ? { animation: anim, accentColor } : { animation: anim };
      effects.push(glossaryLine ? { ...baseEff, glossaryLine } : baseEff);
    } else {
      effects.push({ ...DEFAULT_EFFECT });
    }
  }

  const complementaryOverlays = parseComplementaryOverlays(
    o.complementaryOverlays,
    videoDurationMs
  );

  const creativeInserts = parseCreativeInserts(o.creativeInserts, videoDurationMs);
  const dynamicInserts = parseDynamicInserts(o.dynamicInserts, videoDurationMs);

  return {
    version: 1,
    mood,
    captionStyle,
    videoMotion,
    vignette,
    progressBar,
    keywordEffects: effects,
    complementaryOverlays,
    creativeInserts,
    dynamicInserts,
  };
}

/** Palavras da transcrição (só precisamos disto para cortar contexto junto às keywords). */
export type PlanWordRef = {
  startMs: number;
  text: string;
};

function extractTranscriptPhrases(transcript: string, max: number): string[] {
  const parts = transcript
    .split(/[.!?]+\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 16 && s.length < 92);
  if (parts.length >= 2) return parts.slice(0, max);

  const w = transcript.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let cur = "";
  for (const x of w) {
    const next = cur ? `${cur} ${x}` : x;
    if (next.length > 88) {
      if (cur.length > 14) out.push(cur);
      cur = x;
    } else {
      cur = next;
    }
    if (out.length >= max) break;
  }
  if (cur.length > 14) out.push(cur.slice(0, 90));
  return out.slice(0, max);
}

function snippetAroundKeywordFrame(
  words: readonly PlanWordRef[],
  frame: number,
  fps: number,
  maxLen: number
): string {
  if (!words.length) return "";
  const targetMs = (frame / fps) * 1000;
  let best = 0;
  for (let i = 0; i < words.length; i++) {
    if (Math.abs(words[i].startMs - targetMs) < Math.abs(words[best].startMs - targetMs)) {
      best = i;
    }
  }
  const lo = Math.max(0, best - 5);
  const hi = Math.min(words.length, best + 14);
  return words
    .slice(lo, hi)
    .map((x) => x.text)
    .join(" ")
    .slice(0, maxLen)
    .trim();
}

const DEFAULT_COMP_KINDS: ComplementaryOverlayKind[] = [
  "lower-third",
  "callout-right",
  "title-banner",
  "sticker-tr",
];

const DEFAULT_DYNAMIC_ENTRANCES: DynamicInsertEntrance[] = [
  "spring-pop",
  "fade-zoom",
  "soft-rise",
  "slide-up",
  "spring-pop",
  "fade-zoom",
];

const DEFAULT_ACCENTS = ["#6366f1", "#f97316", "#a855f7", "#ec4899", "#14b8a6"];

/** Ciclo de “cenas” full-frame (referência: neon, grelha, stack, papel, vs, timeline). */
const FALLBACK_SCENE_LAYOUTS: DynamicInsertLayout[] = [
  "frame-neon-brand",
  "frame-tech-grid",
  "frame-stack-hook",
  "frame-paper-sketch",
  "frame-comparison-row",
  "frame-timeline-mini",
];

const SCENE_EMOJIS = ["💡", "⚡", "🎯", "📌", "✨", "🔑"];

function hasAnyFrameScene(inserts: readonly DynamicInsert[]): boolean {
  return inserts.some((x) => x.layout.startsWith("frame-"));
}

function phraseAt(phrases: string[], i: number, fallback: string): string {
  if (!phrases.length) return fallback.slice(0, 88);
  const s = phrases[Math.min(Math.max(0, i), phrases.length - 1)] ?? "";
  return (s.trim() || fallback).slice(0, 90);
}

/**
 * Cenas completas estilo “frame” (preenchidas com trechos da transcrição / keywords).
 */
function buildFallbackFrameScenes(
  transcript: string,
  keywords: readonly { at: number; text: string }[],
  durationMs: number
): DynamicInsert[] {
  const phrases = extractTranscriptPhrases(transcript, 28);
  if (phrases.length === 0 && transcript.trim().length > 8) {
    phrases.push(transcript.trim().slice(0, 88));
  }
  const nScenes = Math.min(6, Math.max(4, Math.round(durationMs / 13_000)));
  const out: DynamicInsert[] = [];

  for (let i = 0; i < nScenes; i++) {
    const layout = FALLBACK_SCENE_LAYOUTS[i % FALLBACK_SCENE_LAYOUTS.length];
    const atMs = Math.round(durationMs * (0.04 + ((i + 0.5) / nScenes) * 0.84));
    let dur = Math.round(durationMs / (nScenes + 0.45));
    dur = Math.max(2800, Math.min(5200, dur));
    if (atMs + dur > durationMs + 120) {
      dur = Math.max(2600, durationMs - atMs + 100);
    }

    const base = {
      atMs: Math.min(Math.max(0, atMs), durationMs - 400),
      durationMs: dur,
      layout,
      entrance: DEFAULT_DYNAMIC_ENTRANCES[i % DEFAULT_DYNAMIC_ENTRANCES.length],
      accentColor: DEFAULT_ACCENTS[i % DEFAULT_ACCENTS.length],
    };

    const k0 = keywords[0]?.text ?? "";
    const k1 = keywords[1]?.text ?? "";
    const kwTitle = (keywords[i % Math.max(keywords.length, 1)]?.text ?? phraseAt(phrases, i * 2, transcript)).slice(
      0,
      72
    );

    const p = (off: number) => phraseAt(phrases, i * 2 + off, transcript);

    switch (layout) {
      case "frame-neon-brand":
        out.push({
          ...base,
          kicker: "DESTAQUE",
          title: kwTitle || "IDEIA PRINCIPAL",
          subtitle: p(1).length > 10 ? p(1) : "Acompanha a explicação no vídeo",
          iconEmoji: SCENE_EMOJIS[i % SCENE_EMOJIS.length],
        });
        break;
      case "frame-tech-grid": {
        const lines = [p(1), p(2), p(3), p(4)].filter((x) => x.length > 10);
        const bodyLines =
          lines.length >= 2
            ? lines.slice(0, 5)
            : [p(0).slice(0, 72), p(1).slice(0, 72), "→ " + p(2).slice(0, 68)].filter((x) => x.length > 8);
        out.push({
          ...base,
          title: (kwTitle || p(0)).slice(0, 40).toUpperCase(),
          bodyLines,
          footerLine: phraseAt(phrases, i * 2 + 5, "CONTEXTO").slice(0, 38).toUpperCase(),
        });
        break;
      }
      case "frame-stack-hook": {
        const bl = [p(2), p(3), p(4)].filter((x) => x.length > 10);
        out.push({
          ...base,
          iconEmoji: SCENE_EMOJIS[(i + 2) % SCENE_EMOJIS.length],
          title: kwTitle.slice(0, 40) || "NO FOCO",
          subtitle: `(${p(0).slice(0, 38) || "…"})`,
          bodyLines:
            bl.length >= 2
              ? bl
              : [p(0).slice(0, 76), "• " + p(1).slice(0, 72), "= " + p(2).slice(0, 64)].filter(
                  (x) => x.length > 6
                ),
        });
        break;
      }
      case "frame-paper-sketch":
        out.push({
          ...base,
          title: p(0).slice(0, 52),
          subtitle: p(1).slice(0, 85),
          footerLine: (k0 || p(2)).slice(0, 48),
          ...(keywords.length >= 2
            ? {
                comparison: {
                  leftValue: k0.slice(0, 26) || p(0).slice(0, 26),
                  leftLabel: "PONTO A",
                  rightValue: k1.slice(0, 26) || p(1).slice(0, 26),
                  rightLabel: "PONTO B",
                },
              }
            : {}),
        });
        break;
      case "frame-comparison-row":
        out.push({
          ...base,
          title: "COMPARA",
          comparison: {
            leftValue: p(0).slice(0, 28),
            leftLabel: "LADO ESQUERDO",
            rightValue: p(1).slice(0, 28),
            rightLabel: "LADO DIREITO",
          },
        });
        break;
      case "frame-timeline-mini":
      default:
        out.push({
          ...base,
          title: kwTitle.slice(0, 36) || "EVOLUÇÃO",
          timelineItems: [
            { caption: "①", label: p(1).slice(0, 46) },
            { caption: "②", label: p(2).slice(0, 46) },
            { caption: "③", label: p(3).slice(0, 46) },
          ],
        });
        break;
    }
  }

  return out;
}

/** Cenas frame extra quando o modelo só devolveu cartões/faixas (sem layout frame-*). */
function appendMissingFrameScenes(
  existing: DynamicInsert[],
  transcript: string,
  keywords: readonly { at: number; text: string }[],
  durationMs: number
): DynamicInsert[] {
  const allScenes = buildFallbackFrameScenes(transcript, keywords, durationMs);
  const want: DynamicInsertLayout[] = [
    "frame-tech-grid",
    "frame-stack-hook",
    "frame-neon-brand",
  ];
  const out = [...existing];
  const slots = [0.26, 0.5, 0.74];
  for (let j = 0; j < want.length && out.length < 12; j++) {
    const layout = want[j]!;
    const src = allScenes.find((s) => s.layout === layout);
    if (!src) continue;
    const atMs = Math.round(durationMs * slots[j]!);
    if (out.some((e) => Math.abs(e.atMs - atMs) < 900)) continue;
    let dur = Math.min(4400, Math.max(3000, src.durationMs));
    if (atMs + dur > durationMs + 100) dur = Math.max(2600, durationMs - atMs + 80);
    out.push({
      ...src,
      layout,
      atMs: Math.min(atMs, durationMs - 400),
      durationMs: dur,
      entrance: DEFAULT_DYNAMIC_ENTRANCES[(j + 4) % DEFAULT_DYNAMIC_ENTRANCES.length],
    });
  }
  return out.slice(0, 12);
}

/**
 * Garante que há overlays e inserts pedagógicos no vídeo quando o JSON do modelo
 * veio vazio (Ollama em baixo, parse incompleto, ou modelo omitiu arrays).
 */
export function ensureDefaultPedagogicalLayers(
  plan: VisualPlan,
  opts: {
    keywords: readonly { at: number; text: string }[];
    transcript: string;
    words: readonly PlanWordRef[];
    durationMs: number;
    fps: number;
  }
): VisualPlan {
  const { keywords, transcript, words, durationMs: dur, fps } = opts;
  const durationMs = Math.max(3000, dur);

  let complementaryOverlays = [...plan.complementaryOverlays];
  let dynamicInserts = [...plan.dynamicInserts];

  if (complementaryOverlays.length === 0 && transcript.trim().length > 20) {
    const phrases = extractTranscriptPhrases(transcript, 5);
    const n = Math.min(4, Math.max(2, phrases.length));
    for (let i = 0; i < n; i++) {
      const text = (phrases[i] ?? transcript.slice(0, 80)).slice(0, 88);
      const sub = phrases[i + 1]?.slice(0, 72);
      const t = i / Math.max(n, 1);
      const atMs = Math.round(durationMs * (0.08 + t * 0.72));
      let durationMsOv = 2400;
      durationMsOv = Math.max(800, Math.min(3800, durationMsOv));
      if (atMs + durationMsOv > durationMs + 200) {
        durationMsOv = Math.max(800, durationMs - atMs + 150);
      }
      const kind = DEFAULT_COMP_KINDS[i % DEFAULT_COMP_KINDS.length];
      const accent = DEFAULT_ACCENTS[i % DEFAULT_ACCENTS.length];
      complementaryOverlays.push({
        atMs: Math.min(atMs, Math.max(0, durationMs - 500)),
        durationMs: durationMsOv,
        kind,
        text,
        ...(kind === "lower-third" && sub ? { subtext: sub } : {}),
        accentColor: accent,
      });
    }
  }

  if (dynamicInserts.length === 0 && transcript.trim().length > 15) {
    dynamicInserts = buildFallbackFrameScenes(transcript, keywords, durationMs);
  } else if (
    dynamicInserts.length > 0 &&
    !hasAnyFrameScene(dynamicInserts) &&
    transcript.trim().length > 15
  ) {
    dynamicInserts = appendMissingFrameScenes(dynamicInserts, transcript, keywords, durationMs);
  }

  if (dynamicInserts.length === 0 && keywords.length > 0 && transcript.trim().length > 8) {
    const atMs = Math.max(0, Math.round(durationMs * 0.22));
    let dur = Math.min(4200, Math.round(durationMs * 0.38));
    if (atMs + dur > durationMs + 80) dur = Math.max(2800, durationMs - atMs + 60);
    dynamicInserts = [
      {
        atMs: Math.min(atMs, durationMs - 450),
        durationMs: dur,
        layout: "frame-neon-brand",
        entrance: "fade-zoom",
        kicker: "DESTAQUE",
        title: keywords[0].text.slice(0, 48),
        subtitle: snippetAroundKeywordFrame(words, keywords[0].at, fps, 96) || "Segue no vídeo",
        iconEmoji: "💡",
        accentColor: "#a855f7",
      },
    ];
  }

  return {
    ...plan,
    complementaryOverlays,
    dynamicInserts,
  };
}
