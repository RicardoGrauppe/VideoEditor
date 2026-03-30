/**
 * Inserts pedagógicos com animações de entrada/saída (plano visual dynamicInserts).
 */
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { DynamicInsert } from "../lib/visual-plan";
import { VERTICAL_SAFE } from "./safe-zone";
import { insertEntranceMotion } from "./insert-entrance";
import { FrameTemplateDynamicInsert } from "./frame-template-layouts";

const { hMarginPct, insertStripBottomPct, stickerTopPct } = VERTICAL_SAFE;

function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  if (h.length !== 6) return `rgba(255,255,255,${alpha})`;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

const DynamicInsertItem: React.FC<{ insert: DynamicInsert }> = ({ insert }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const startF = Math.round((insert.atMs / 1000) * fps);
  const durF = Math.max(1, Math.round((insert.durationMs / 1000) * fps));
  const local = frame - startF;
  if (local < 0 || local > durF) return null;

  const enter = spring({
    frame: Math.min(local, 22),
    fps,
    config: { damping: 16, stiffness: 170, mass: 0.62 },
  });
  const exitOp = interpolate(local, [durF - 18, durF], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const { tx, ty, sc, opMul } = insertEntranceMotion(insert.entrance, enter);
  const op = exitOp * opMul;

  const accent = insert.accentColor ?? "#7c3aed";
  const accentSoft = hexToRgba(accent.startsWith("#") && accent.length === 7 ? accent : "#7c3aed", 0.95);

  const barGrow = interpolate(local, [0, Math.min(16, durF * 0.25)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const pulse =
    1 + 0.02 * Math.sin((local / Math.max(durF, 1)) * Math.PI * 3);

  const titleStyle: React.CSSProperties = {
    fontFamily: "-apple-system, 'SF Pro Text', sans-serif",
    fontWeight: 800,
    color: "#fff",
    letterSpacing: "-0.03em",
    lineHeight: 1.2,
    textShadow: "0 2px 16px rgba(0,0,0,0.75)",
  };

  const subtitleStyle: React.CSSProperties = {
    fontFamily: "-apple-system, 'SF Pro Text', sans-serif",
    fontWeight: 500,
    fontSize: 19,
    color: "rgba(255,255,255,0.88)",
    lineHeight: 1.35,
    marginTop: 8,
    textShadow: "0 2px 12px rgba(0,0,0,0.65)",
  };

  const contentInner = (
    <>
      <div
        style={{
          height: 4,
          borderRadius: 2,
          background: accentSoft,
          marginBottom: 12,
          transformOrigin: "left center",
          transform: `scaleX(${barGrow})`,
          boxShadow: `0 0 20px ${hexToRgba(accent.length === 7 ? accent : "#7c3aed", 0.45)}`,
        }}
      />
      <div style={{ ...titleStyle, fontSize: insert.layout === "corner-chip" ? 17 : 26 }}>
        {insert.title}
      </div>
      {insert.subtitle && (
        <div style={subtitleStyle}>{insert.subtitle}</div>
      )}
    </>
  );

  const motionWrap = (children: React.ReactNode, extra?: React.CSSProperties) => (
    <div
      style={{
        opacity: op,
        transform: `translate(${tx}px, ${ty}px) scale(${sc * pulse})`,
        transformOrigin: "center center",
        ...extra,
      }}
    >
      {children}
    </div>
  );

  if (insert.layout.startsWith("frame-")) {
    return (
      <FrameTemplateDynamicInsert
        insert={insert}
        op={op}
        tx={tx}
        ty={ty}
        sc={sc}
        pulse={pulse}
        local={local}
      />
    );
  }

  if (insert.layout === "focus-fill") {
    const dimOp = interpolate(local, [0, 14], [0, 0.62], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    return (
      <>
        <AbsoluteFill
          style={{
            background: `rgba(0,0,0,${dimOp * exitOp})`,
            zIndex: 21,
            pointerEvents: "none",
          }}
        />
        <AbsoluteFill style={{ zIndex: 22, pointerEvents: "none", justifyContent: "center", alignItems: "center", display: "flex" }}>
          {motionWrap(
            <div
              style={{
                marginLeft: `${hMarginPct}%`,
                marginRight: `${hMarginPct}%`,
                maxWidth: "92%",
                padding: "22px 24px",
                borderRadius: 18,
                background: "rgba(12,12,14,0.92)",
                border: `1px solid ${hexToRgba(accent.length === 7 ? accent : "#7c3aed", 0.45)}`,
                boxShadow: "0 24px 60px rgba(0,0,0,0.55)",
                backdropFilter: "blur(14px)",
              }}
            >
              {contentInner}
            </div>
          )}
        </AbsoluteFill>
      </>
    );
  }

  if (insert.layout === "strip-lower") {
    return (
      <div
        style={{
          position: "absolute",
          bottom: `${insertStripBottomPct}%`,
          left: `${hMarginPct}%`,
          right: `${hMarginPct}%`,
          zIndex: 22,
          pointerEvents: "none",
          display: "flex",
          justifyContent: "center",
        }}
      >
        {motionWrap(
          <div
            style={{
              width: "100%",
              padding: "14px 18px 16px",
              borderRadius: 14,
              background: "linear-gradient(180deg, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.72) 100%)",
              borderTop: `3px solid ${accentSoft}`,
              boxShadow: "0 12px 40px rgba(0,0,0,0.4)",
            }}
          >
            {contentInner}
          </div>,
          { width: "100%" }
        )}
      </div>
    );
  }

  if (insert.layout === "corner-chip") {
    return (
      <div
        style={{
          position: "absolute",
          top: `${stickerTopPct + 2}%`,
          left: `${hMarginPct}%`,
          maxWidth: "78%",
          zIndex: 22,
          pointerEvents: "none",
        }}
      >
        {motionWrap(
          <div
            style={{
              padding: "12px 16px",
              borderRadius: 9999,
              background: "rgba(0,0,0,0.78)",
              border: `2px solid ${accentSoft}`,
              boxShadow: "0 10px 28px rgba(0,0,0,0.35)",
            }}
          >
            {contentInner}
          </div>
        )}
      </div>
    );
  }

  if (insert.layout === "split-hint") {
    return (
      <AbsoluteFill
        style={{
          zIndex: 22,
          pointerEvents: "none",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        {motionWrap(
          <div
            style={{
              marginLeft: `${hMarginPct}%`,
              marginRight: `${hMarginPct}%`,
              padding: "20px 22px",
              borderRadius: 16,
              background: "rgba(8,8,10,0.88)",
              border: "1px solid rgba(255,255,255,0.12)",
              boxShadow: "0 16px 48px rgba(0,0,0,0.45)",
              textAlign: "center",
            }}
          >
            <div style={{ ...titleStyle, fontSize: 24 }}>{insert.title}</div>
            {insert.subtitle && (
              <>
                <div
                  style={{
                    margin: "12px 0",
                    height: 1,
                    background: `linear-gradient(90deg, transparent, ${accentSoft}, transparent)`,
                    opacity: 0.85,
                  }}
                />
                <div style={{ ...subtitleStyle, color: accentSoft, fontWeight: 600, fontSize: 20 }}>
                  {insert.subtitle}
                </div>
              </>
            )}
          </div>
        )}
      </AbsoluteFill>
    );
  }

  /* card-mid (default) */
  return (
    <AbsoluteFill
      style={{
        zIndex: 22,
        pointerEvents: "none",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      {motionWrap(
        <div
          style={{
            marginTop: "-6%",
            marginLeft: `${hMarginPct}%`,
            marginRight: `${hMarginPct}%`,
            maxWidth: "90%",
            padding: "20px 22px",
            borderRadius: 16,
            background: "rgba(0,0,0,0.78)",
            borderLeft: `5px solid ${accentSoft}`,
            boxShadow: "0 16px 44px rgba(0,0,0,0.42)",
            backdropFilter: "blur(10px)",
          }}
        >
          {contentInner}
        </div>
      )}
    </AbsoluteFill>
  );
};

type DynamicInsertsLayerProps = { inserts: DynamicInsert[] };

export const DynamicInsertsLayer: React.FC<DynamicInsertsLayerProps> = ({ inserts }) => (
  <>
    {inserts.map((ins, i) => (
      <DynamicInsertItem key={`di-${i}-${ins.atMs}`} insert={ins} />
    ))}
  </>
);
