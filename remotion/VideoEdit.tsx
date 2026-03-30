/**
 * The Remotion composition that gets rendered for each processed video.
 * Safe zone 9:16 para Reels / TikTok / Shorts; legendas acima da zona de UI inferior.
 */
import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";
import { Video } from "@remotion/media";
import type {
  VisualPlan,
  KeywordEffectPlan,
  KeywordAnimationId,
  ComplementaryOverlay,
} from "../lib/visual-plan";
import type { EditorOptions } from "../lib/editor-options";
import { DEFAULT_EDITOR_OPTIONS } from "../lib/editor-options";
import { VERTICAL_SAFE } from "./safe-zone";
import { DynamicInsertsLayer } from "./DynamicInserts";

export type WordChunk = {
  text: string;
  startMs: number;
  endMs: number;
};

export type KeywordMoment = {
  at: number;
  text: string;
};

export type VideoEditProps = {
  videoFile: string;
  words: WordChunk[];
  keywords: KeywordMoment[];
  durationMs: number;
  visualPlan: VisualPlan;
  editorOptions?: EditorOptions;
};

const { hMarginPct, captionBottomPct, keywordTopPct, lowerThirdBottomPct, stickerTopPct, titleTopPct } =
  VERTICAL_SAFE;

function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  if (h.length !== 6) return `rgba(0,0,0,${alpha})`;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

// ---------------------------------------------------------------------------
// Captions — safe zone inferior (acima dos botões das apps)
// ---------------------------------------------------------------------------
const Captions: React.FC<{
  words: WordChunk[];
  captionStyle: VisualPlan["captionStyle"];
  textColor: string;
  bgColorHex: string;
  showBackground: boolean;
  wordsPerLine: number;
  maxLines: number;
}> = ({
  words,
  captionStyle,
  textColor,
  bgColorHex,
  showBackground,
  wordsPerLine,
  maxLines,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentMs = (frame / fps) * 1000;

  const wpl = Math.max(1, Math.min(12, Math.round(wordsPerLine)));
  const maxL = Math.max(1, Math.min(5, Math.round(maxLines)));
  const maxWordsInBlock = wpl * maxL;

  const fontSize = captionStyle === "bold" ? 38 : captionStyle === "minimal" ? 26 : 32;
  const springCfg =
    captionStyle === "bold"
      ? { damping: 14, stiffness: 220, mass: 0.5 }
      : captionStyle === "minimal"
        ? { damping: 20, stiffness: 140, mass: 0.7 }
        : { damping: 16, stiffness: 180, mass: 0.6 };

  const visible = words.filter((w) => w.startMs <= currentMs + 50);
  if (visible.length === 0) return null;

  let blockStart = visible.length - 1;
  for (let i = visible.length - 1; i > 0; i--) {
    const gap = visible[i].startMs - visible[i - 1].endMs;
    if (gap > 500) {
      blockStart = i;
      break;
    }
    if (visible.length - i >= maxWordsInBlock) {
      blockStart = i;
      break;
    }
    blockStart = 0;
  }

  const block = visible.slice(blockStart);
  const tail = block.slice(-maxWordsInBlock);
  const lines: WordChunk[][] = [];
  for (let i = 0; i < tail.length; i += wpl) {
    lines.push(tail.slice(i, i + wpl));
  }

  const lastWord = tail[tail.length - 1];
  const fadeOut = interpolate(currentMs, [lastWord.endMs + 100, lastWord.endMs + 500], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const bgAlpha =
    captionStyle === "minimal" ? 0.48 : captionStyle === "bold" ? 0.78 : 0.62;
  const bg = hexToRgba(bgColorHex, bgAlpha);

  const noBgShadow =
    "0 0 10px rgba(0,0,0,0.95), 0 2px 4px rgba(0,0,0,0.9), 0 0 1px rgba(0,0,0,1)";

  const renderWord = (w: WordChunk, idxInTail: number) => {
    const isNew = idxInTail === tail.length - 1;
    const enterP = spring({
      frame: frame - Math.round((w.startMs / 1000) * fps),
      fps,
      config: springCfg,
    });
    const ty = interpolate(enterP, [0, 1], [10, 0]);
    const op = interpolate(enterP, [0, 1], [0, 1]);
    return (
      <span
        key={`${w.startMs}-${idxInTail}`}
        style={{
          display: "inline-block",
          marginRight: "0.26em",
          transform: isNew ? `translateY(${ty}px)` : undefined,
          opacity: isNew ? op : 1,
          textShadow: showBackground ? undefined : noBgShadow,
        }}
      >
        {w.text}
      </span>
    );
  };

  let offsetAcc = 0;
  const lineOffsets = lines.map((line) => {
    const start = offsetAcc;
    offsetAcc += line.length;
    return start;
  });

  return (
    <div
      style={{
        position: "absolute",
        bottom: `${captionBottomPct}%`,
        left: `${hMarginPct}%`,
        right: `${hMarginPct}%`,
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-end",
        opacity: fadeOut,
        zIndex: 26,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          background: showBackground ? bg : "transparent",
          backdropFilter: showBackground ? "blur(12px)" : "none",
          borderRadius: showBackground ? 14 : 0,
          padding: showBackground ? "12px 22px" : "6px 10px",
          maxWidth: "100%",
          textAlign: "center",
          fontFamily: "-apple-system, 'SF Pro Text', sans-serif",
          fontSize,
          fontWeight: captionStyle === "bold" ? 700 : 600,
          color: textColor,
          lineHeight: 1.28,
          letterSpacing: "-0.01em",
          boxShadow: showBackground ? "0 4px 24px rgba(0,0,0,0.35)" : "none",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: showBackground ? 6 : 4,
        }}
      >
        {lines.map((lineWords, lineI) => (
          <div
            key={lineI}
            style={{
              display: "flex",
              flexWrap: "nowrap",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {lineWords.map((w, j) => renderWord(w, (lineOffsets[lineI] ?? 0) + j))}
          </div>
        ))}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Keyword pops — topo da safe zone (não tapam o centro do vídeo nem as legendas)
// ---------------------------------------------------------------------------
const KEYWORD_DURATION = 72;

function keywordMotion(
  animation: KeywordAnimationId,
  local: number,
  enterP: number
): { tx: number; ty: number; scale: number; rot: number; op: number } {
  const exitOp = interpolate(local, [KEYWORD_DURATION - 12, KEYWORD_DURATION], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const baseOp = Math.min(enterP, exitOp);

  switch (animation) {
    case "bounce": {
      const ty = interpolate(enterP, [0, 1], [40, 0]);
      const scale = interpolate(enterP, [0, 0.45, 0.75, 1], [0.75, 1.1, 0.95, 1]);
      return { tx: 0, ty, scale, rot: 0, op: baseOp };
    }
    case "slide-up": {
      const ty = interpolate(enterP, [0, 1], [44, 0]);
      const scale = interpolate(enterP, [0, 1], [0.92, 1]);
      return { tx: 0, ty, scale, rot: 0, op: baseOp };
    }
    case "fade": {
      const scale = interpolate(enterP, [0, 1], [0.98, 1]);
      const op = interpolate(enterP, [0, 1], [0, 1]) * exitOp;
      return { tx: 0, ty: 0, scale, rot: 0, op };
    }
    case "pulse": {
      const ty = interpolate(enterP, [0, 1], [14, 0]);
      const pulse = 1 + 0.05 * Math.sin((local / KEYWORD_DURATION) * Math.PI * 4);
      const scale = interpolate(enterP, [0, 1], [0.88, 1]) * pulse;
      return { tx: 0, ty, scale, rot: 0, op: baseOp };
    }
    case "shake": {
      const ty = interpolate(enterP, [0, 1], [18, 0]);
      const scale = interpolate(enterP, [0, 1], [0.9, 1]);
      const shake =
        local < KEYWORD_DURATION - 14
          ? Math.sin(local * 1.1) * (1 - enterP) * 3 + Math.sin(local * 0.7) * 2
          : 0;
      return { tx: shake, ty, scale, rot: 0, op: baseOp };
    }
    case "spring-pop":
    default: {
      const ty = interpolate(enterP, [0, 1], [16, 0]);
      const scale = interpolate(enterP, [0, 1], [0.9, 1]);
      return { tx: 0, ty, scale, rot: 0, op: baseOp };
    }
  }
}

const KeywordPop: React.FC<{
  atFrame: number;
  label: string;
  effect: KeywordEffectPlan;
}> = ({ atFrame, label, effect }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = frame - atFrame;

  if (local < 0 || local > KEYWORD_DURATION) return null;

  const springCfg =
    effect.animation === "bounce"
      ? { damping: 10, stiffness: 200, mass: 0.55 }
      : effect.animation === "fade"
        ? { damping: 22, stiffness: 120, mass: 0.8 }
        : { damping: 14, stiffness: 160, mass: 0.7 };

  const enterP = spring({ frame: local, fps, config: springCfg });
  const { tx, ty, scale, rot, op } = keywordMotion(effect.animation, local, enterP);

  const bg = effect.accentColor ?? "rgba(255,255,255,0.94)";
  const glossary = effect.glossaryLine?.trim();

  return (
    <div
      style={{
        position: "absolute",
        top: `${keywordTopPct}%`,
        left: `${hMarginPct}%`,
        right: `${hMarginPct}%`,
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
        transform: `translateX(${tx}px) translateY(${ty}px) scale(${scale}) rotate(${rot}deg)`,
        transformOrigin: "top center",
        opacity: op,
        zIndex: 20,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          background: bg,
          backdropFilter: "blur(16px)",
          borderRadius: glossary ? 20 : 9999,
          padding: glossary ? "10px 22px 12px" : "12px 26px",
          maxWidth: `${100 - 2 * hMarginPct}%`,
          fontFamily: "-apple-system, 'SF Pro Text', sans-serif",
          fontSize: 25,
          fontWeight: 700,
          color: "#0A0A0A",
          letterSpacing: "-0.02em",
          boxShadow: "0 8px 28px rgba(0,0,0,0.2)",
          textAlign: "center",
          lineHeight: 1.2,
        }}
      >
        <div>{label}</div>
        {glossary && (
          <div
            style={{
              marginTop: 6,
              fontSize: 15,
              fontWeight: 500,
              fontStyle: "italic",
              color: "rgba(10,10,10,0.78)",
              lineHeight: 1.35,
              maxWidth: 320,
              marginLeft: "auto",
              marginRight: "auto",
            }}
          >
            {glossary}
          </div>
        )}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Overlays complementares (plano visual pós-keywords)
// ---------------------------------------------------------------------------
const ComplementaryOverlayItem: React.FC<{ overlay: ComplementaryOverlay }> = ({ overlay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const startF = Math.round((overlay.atMs / 1000) * fps);
  const durF = Math.max(1, Math.round((overlay.durationMs / 1000) * fps));
  const local = frame - startF;
  if (local < 0 || local > durF) return null;

  const enter = spring({
    frame: Math.min(local, 18),
    fps,
    config: { damping: 15, stiffness: 140, mass: 0.65 },
  });
  const exitOp = interpolate(local, [durF - 14, durF], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const op = Math.min(enter, exitOp);
  const accent = overlay.accentColor ?? "#ffffff";

  if (overlay.kind === "lower-third") {
    const slide = interpolate(enter, [0, 1], [-28, 0]);
    return (
      <div
        style={{
          position: "absolute",
          bottom: `${lowerThirdBottomPct}%`,
          left: `${hMarginPct}%`,
          right: `${hMarginPct}%`,
          opacity: op,
          zIndex: 18,
          transform: `translateX(${slide}px)`,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "stretch",
            borderRadius: 12,
            overflow: "hidden",
            boxShadow: "0 12px 40px rgba(0,0,0,0.45)",
          }}
        >
          <div style={{ width: 5, background: accent, flexShrink: 0 }} />
          <div
            style={{
              flex: 1,
              background: "linear-gradient(90deg, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.65) 100%)",
              padding: "14px 18px",
            }}
          >
            <div
              style={{
                fontFamily: "-apple-system, 'SF Pro Text', sans-serif",
                fontSize: 26,
                fontWeight: 800,
                color: "white",
                letterSpacing: "-0.03em",
                lineHeight: 1.15,
              }}
            >
              {overlay.text}
            </div>
            {overlay.subtext && (
              <div
                style={{
                  marginTop: 6,
                  fontSize: 17,
                  fontWeight: 500,
                  color: "rgba(255,255,255,0.72)",
                }}
              >
                {overlay.subtext}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (overlay.kind === "sticker-tr" || overlay.kind === "sticker-tl") {
    const isR = overlay.kind === "sticker-tr";
    const rot = interpolate(enter, [0, 1], [isR ? 14 : -14, 0]);
    const sc = interpolate(enter, [0, 1], [0.5, 1]);
    return (
      <div
        style={{
          position: "absolute",
          top: `${stickerTopPct}%`,
          [isR ? "right" : "left"]: `${hMarginPct}%`,
          opacity: op,
          zIndex: 18,
          transform: `rotate(${rot}deg) scale(${sc})`,
          transformOrigin: isR ? "top right" : "top left",
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            padding: "10px 16px",
            borderRadius: 14,
            background: hexToRgba(
              accent.startsWith("#") && accent.length === 7 ? accent : "#ffffff",
              0.92
            ),
            border: "2px solid rgba(255,255,255,0.35)",
            fontFamily: "-apple-system, 'SF Pro Text', sans-serif",
            fontSize: 20,
            fontWeight: 800,
            color: "#111",
            maxWidth: 220,
            boxShadow: "0 6px 20px rgba(0,0,0,0.25)",
          }}
        >
          {overlay.text}
        </div>
      </div>
    );
  }

  if (overlay.kind === "callout-right") {
    const slide = interpolate(enter, [0, 1], [40, 0]);
    return (
      <div
        style={{
          position: "absolute",
          top: "36%",
          right: `${hMarginPct}%`,
          maxWidth: "58%",
          opacity: op,
          zIndex: 18,
          transform: `translateX(${slide}px)`,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            position: "relative",
            padding: "16px 20px 16px 22px",
            borderRadius: "4px 16px 16px 16px",
            background: "rgba(0,0,0,0.82)",
            borderLeft: `4px solid ${accent}`,
          }}
        >
          <div
            style={{
              fontFamily: "-apple-system, 'SF Pro Text', sans-serif",
              fontSize: 24,
              fontWeight: 700,
              color: "white",
              lineHeight: 1.25,
            }}
          >
            {overlay.text}
          </div>
        </div>
      </div>
    );
  }

  /* title-banner */
  const widen = interpolate(enter, [0, 1], [0.88, 1]);
  return (
    <div
      style={{
        position: "absolute",
        top: `${titleTopPct}%`,
        left: `${hMarginPct}%`,
        right: `${hMarginPct}%`,
        display: "flex",
        justifyContent: "center",
        opacity: op,
        zIndex: 18,
        transform: `scaleX(${widen})`,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          padding: "12px 28px",
          borderRadius: 8,
          background: `linear-gradient(180deg, ${hexToRgba(accent, 0.95)} 0%, ${hexToRgba(accent, 0.75)} 100%)`,
          boxShadow: "0 8px 32px rgba(0,0,0,0.35)",
        }}
      >
        <div
          style={{
            fontFamily: "-apple-system, 'SF Pro Text', sans-serif",
            fontSize: 28,
            fontWeight: 900,
            color: "#0a0a0a",
            textAlign: "center",
            letterSpacing: "-0.04em",
            textTransform: "uppercase",
          }}
        >
          {overlay.text}
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Progress bar
// ---------------------------------------------------------------------------
const ProgressBar: React.FC<{ mode: VisualPlan["progressBar"]; forceHidden: boolean }> = ({
  mode,
  forceHidden,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const progress = frame / (durationInFrames - 1);
  const effectiveMode = forceHidden || mode === "hidden" ? "hidden" : mode;
  const opacity =
    effectiveMode === "hidden"
      ? 0
      : interpolate(frame, [30, 60], [0, 0.85], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
  const h = effectiveMode === "thick" ? 6 : 3;
  return (
    <>
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: h,
          background: "rgba(255,255,255,0.15)",
          opacity,
          zIndex: 10,
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          width: `${progress * 100}%`,
          height: h,
          background: "white",
          opacity,
          zIndex: 11,
        }}
      />
    </>
  );
};

function vignetteOpacity(v: VisualPlan["vignette"]): number {
  if (v === "light") return 0.28;
  if (v === "heavy") return 0.52;
  return 0.4;
}

function videoScaleRange(m: VisualPlan["videoMotion"]): [number, number] {
  if (m === "none") return [1, 1];
  if (m === "medium") return [1, 1.07];
  return [1, 1.035];
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
export const VideoEdit: React.FC<VideoEditProps> = ({
  videoFile,
  words,
  keywords,
  visualPlan,
  editorOptions: editorProp,
}) => {
  const editor = editorProp ?? DEFAULT_EDITOR_OPTIONS;
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();

  const [s0, s1] = videoScaleRange(visualPlan.videoMotion);
  const videoScale = interpolate(frame, [0, durationInFrames], [s0, s1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const globalOpacity = interpolate(
    frame,
    [0, 12, durationInFrames - 24, durationInFrames],
    [0, 1, 1, 0],
    { easing: Easing.inOut(Easing.quad), extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const vig = vignetteOpacity(visualPlan.vignette);
  const hideProgress = !editor.showProgressBar || visualPlan.progressBar === "hidden";

  const overlays = visualPlan.complementaryOverlays ?? [];

  return (
    <AbsoluteFill style={{ background: "#000", opacity: globalOpacity }}>
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <Video
          src={staticFile(`uploads/${videoFile}`)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: `scale(${videoScale})`,
            transformOrigin: "center center",
          }}
        />
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 68% 72% at 50% 48%, transparent 38%, rgba(0,0,0,${vig}) 100%)`,
          pointerEvents: "none",
        }}
      />

      {overlays.map((ov, i) => (
        <ComplementaryOverlayItem key={`ov-${i}-${ov.atMs}`} overlay={ov} />
      ))}

      {editor.showDynamicInserts && visualPlan.dynamicInserts.length > 0 && (
        <DynamicInsertsLayer inserts={visualPlan.dynamicInserts} />
      )}

      {editor.extraAnimations.map((ex) => (
        <KeywordPop
          key={ex.id}
          atFrame={Math.round((ex.atMs / 1000) * fps)}
          label={ex.text}
          effect={{
            animation: ex.animation,
            accentColor: ex.accentColor,
          }}
        />
      ))}

      {editor.showKeywordBubbles &&
        keywords.map((kw, i) => (
          <KeywordPop
            key={`kw-${i}`}
            atFrame={kw.at}
            label={kw.text}
            effect={visualPlan.keywordEffects[i] ?? { animation: "spring-pop" }}
          />
        ))}

      {editor.showCaptions && (
        <Captions
          words={words}
          captionStyle={visualPlan.captionStyle}
          textColor={editor.captionTextColor}
          bgColorHex={editor.captionBgColor}
          showBackground={editor.captionShowBackground}
          wordsPerLine={editor.captionWordsPerLine}
          maxLines={editor.captionMaxLines}
        />
      )}

      <ProgressBar mode={visualPlan.progressBar} forceHidden={hideProgress} />
    </AbsoluteFill>
  );
};
