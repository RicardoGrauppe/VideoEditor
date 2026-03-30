/**
 * Áreas seguras para vídeo vertical 9:16 (720×1280) — Reels, TikTok, Shorts.
 * Evita o fundo (UI da app) e o topo (notch/status). Legendas acima da zona de risco inferior.
 */
export const VERTICAL_SAFE = {
  /** Margem horizontal (% da largura) */
  hMarginPct: 5,
  /** Legenda: distância do fundo do frame (%) — mais alto = mais para cima */
  captionBottomPct: 30,
  /** Bolhas de keyword: topo da safe zone (abaixo de notch/título), longe do centro do vídeo */
  keywordTopPct: 18,
  /** Overlays tipo lower-third: entre keywords e legendas */
  lowerThirdBottomPct: 42,
  /** Faixa de insert pedagógico (strip-lower), entre lower-third e legendas */
  insertStripBottomPct: 36,
  /** Stickers / cantos — distância do topo */
  stickerTopPct: 11,
  /** Banner título — do topo */
  titleTopPct: 13,
} as const;
