/**
 * Frames padrão (referências: papel sketch, neon/imersão, grelha técnica + neon,
 * stack explicativo, comparação, mini-timeline). Texto/estrutura vêm do JSON (dynamicInserts).
 */
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { DynamicInsert } from "../lib/visual-plan";
import { VERTICAL_SAFE } from "./safe-zone";

const { hMarginPct } = VERTICAL_SAFE;

function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  if (h.length !== 6) return `rgba(255,255,255,${alpha})`;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function stagger(local: number, i: number, step = 9): number {
  return interpolate(local, [4 + i * step, 11 + i * step], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
}

const gridBackground: React.CSSProperties = {
  backgroundColor: "#070707",
  backgroundImage: `
    linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)
  `,
  backgroundSize: "22px 22px",
};

const paperBackground: React.CSSProperties = {
  background: `
    radial-gradient(ellipse 120% 80% at 20% 30%, rgba(255,255,255,0.35) 0%, transparent 50%),
    radial-gradient(ellipse 90% 70% at 80% 70%, rgba(0,0,0,0.04) 0%, transparent 45%),
    linear-gradient(155deg, #ebe6dc 0%, #dcd3c4 40%, #e5ddd0 100%)
  `,
};

const neonGradientTitle = (from: string, to: string): React.CSSProperties => ({
  backgroundImage: `linear-gradient(105deg, ${from}, ${to})`,
  WebkitBackgroundClip: "text",
  WebkitTextFillColor: "transparent",
  backgroundClip: "text",
  color: "transparent",
});

const capsNeon = (local: number, i: number): React.CSSProperties => ({
  opacity: stagger(local, i),
  fontFamily: "-apple-system, 'SF Pro Text', system-ui, sans-serif",
  fontWeight: 900,
  fontStyle: "italic",
  textTransform: "uppercase",
  fontSize: 22,
  letterSpacing: "0.04em",
  backgroundImage: "linear-gradient(180deg, #fff3a1 0%, #ff6a00 55%, #c2410c 100%)",
  WebkitBackgroundClip: "text",
  WebkitTextFillColor: "transparent",
  backgroundClip: "text",
  filter: "drop-shadow(0 0 14px rgba(255,100,0,0.55))",
});

type FrameProps = {
  insert: DynamicInsert;
  op: number;
  tx: number;
  ty: number;
  sc: number;
  pulse: number;
  local: number;
};

export const FrameTemplateDynamicInsert: React.FC<FrameProps> = ({
  insert,
  op,
  tx,
  ty,
  sc,
  pulse,
  local,
}) => {
  const accent = insert.accentColor ?? "#a855f7";
  const accentHex = accent.startsWith("#") && accent.length === 7 ? accent : "#a855f7";
  const margin = hMarginPct;

  const motionStyle: React.CSSProperties = {
    opacity: op,
    transform: `translate(${tx}px, ${ty}px) scale(${sc * pulse})`,
    transformOrigin: "center center",
    width: "100%",
    height: "100%",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  };

  if (insert.layout === "frame-paper-sketch") {
    const cmp = insert.comparison;
    return (
      <AbsoluteFill style={{ zIndex: 22, pointerEvents: "none" }}>
        <div style={motionStyle}>
          <div
            style={{
              width: `calc(100% - ${margin * 2}%)`,
              height: `calc(100% - ${margin * 2}%)`,
              margin: `${margin}%`,
              borderRadius: 14,
              border: "2.5px dashed rgba(60,50,40,0.45)",
              boxShadow: "inset 0 0 100px rgba(0,0,0,0.07), 0 8px 32px rgba(0,0,0,0.12)",
              ...paperBackground,
              padding: "6% 5%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                fontFamily: "'Segoe Print', 'Bradley Hand', 'Apple Chancery', cursive",
                color: "#2a2620",
                textAlign: "center",
              }}
            >
              {cmp ? (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-end",
                    gap: 12,
                    marginTop: "4%",
                  }}
                >
                  <div style={{ flex: 1, textAlign: "center" }}>
                    <div style={{ fontSize: 32, fontWeight: 700, lineHeight: 1.1 }}>
                      {cmp.leftValue}
                    </div>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: "#c45c1a",
                        marginTop: 6,
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                        textShadow: "0 1px 0 rgba(255,255,255,0.4)",
                      }}
                    >
                      {cmp.leftLabel}
                    </div>
                  </div>
                  <div style={{ flex: 1, textAlign: "center" }}>
                    <div style={{ fontSize: 32, fontWeight: 700, lineHeight: 1.1 }}>
                      {cmp.rightValue}
                    </div>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: "#c45c1a",
                        marginTop: 6,
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                      }}
                    >
                      {cmp.rightLabel}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div style={{ fontSize: 30, fontWeight: 700, marginTop: "8%" }}>{insert.title}</div>
                  {insert.subtitle && (
                    <div style={{ fontSize: 17, color: "#a85f22", marginTop: 10 }}>{insert.subtitle}</div>
                  )}
                </>
              )}
            </div>
            {insert.footerLine && (
              <div
                style={{
                  textAlign: "center",
                  fontFamily: "'Segoe Print', 'Bradley Hand', cursive",
                  fontSize: 26,
                  fontWeight: 800,
                  color: "#1f1c18",
                  marginBottom: "3%",
                  opacity: stagger(local, cmp ? 4 : 2, 10),
                }}
              >
                {insert.footerLine}
              </div>
            )}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  if (insert.layout === "frame-neon-brand") {
    return (
      <AbsoluteFill
        style={{
          zIndex: 22,
          pointerEvents: "none",
          background:
            "radial-gradient(ellipse 90% 70% at 50% 35%, rgba(120,40,180,0.35) 0%, transparent 55%), #08020f",
        }}
      >
        <div style={motionStyle}>
          <div
            style={{
              width: `calc(100% - ${margin * 2}%)`,
              paddingTop: "12%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
            }}
          >
            {insert.kicker && (
              <div
                style={{
                  opacity: stagger(local, 0),
                  color: "rgba(255,255,255,0.75)",
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: "0.35em",
                  textTransform: "uppercase",
                  marginBottom: 10,
                }}
              >
                {insert.kicker}
              </div>
            )}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                justifyContent: "center",
                flexWrap: "wrap",
              }}
            >
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 12,
                  border: `2px solid ${hexToRgba(accentHex, 0.9)}`,
                  boxShadow: `0 0 24px ${hexToRgba(accentHex, 0.5)}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 22,
                  color: "#fff",
                  opacity: stagger(local, 1),
                }}
              >
                {insert.iconEmoji ?? "◇"}
              </div>
              <div style={{ textAlign: "left", maxWidth: "72%" }}>
                <div
                  style={{
                    ...neonGradientTitle(accentHex, "#ec4899"),
                    fontSize: 34,
                    fontWeight: 900,
                    lineHeight: 1.1,
                    filter: `drop-shadow(0 0 18px ${hexToRgba(accentHex, 0.4)})`,
                    opacity: stagger(local, 2),
                  }}
                >
                  {insert.title}
                </div>
              </div>
            </div>
            {insert.subtitle && (
              <div
                style={{
                  marginTop: "10%",
                  color: "rgba(255,255,255,0.9)",
                  fontSize: 17,
                  fontWeight: 500,
                  opacity: stagger(local, 3),
                }}
              >
                {insert.subtitle}
              </div>
            )}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  if (insert.layout === "frame-tech-grid") {
    const lines = insert.bodyLines ?? [];
    return (
      <AbsoluteFill style={{ zIndex: 22, pointerEvents: "none", ...gridBackground }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse 80% 55% at 50% 100%, rgba(255,100,30,0.22) 0%, transparent 55%)",
            pointerEvents: "none",
          }}
        />
        <div style={motionStyle}>
          <div
            style={{
              width: `calc(100% - ${margin * 2}%)`,
              height: `calc(100% - ${margin * 2}%)`,
              margin: `${margin}%`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              paddingTop: "10%",
            }}
          >
            <div style={capsNeon(local, 0)}>{insert.title}</div>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 14, width: "100%", alignItems: "center" }}>
              {lines.map((line, i) => (
                <div
                  key={i}
                  style={{
                    opacity: stagger(local, i + 1),
                    color: i % 2 === 0 ? "#fff" : "#ff8c42",
                    fontSize: i === lines.length - 1 ? 30 : 20,
                    fontWeight: 800,
                    fontStyle: "italic",
                    textAlign: "center",
                    textShadow:
                      i % 2 === 0
                        ? "0 0 20px rgba(255,255,255,0.35)"
                        : "0 0 22px rgba(255,120,40,0.55)",
                    maxWidth: "92%",
                  }}
                >
                  {line}
                </div>
              ))}
              {!lines.length && insert.subtitle && (
                <div
                  style={{
                    opacity: stagger(local, 1),
                    color: "#fff",
                    fontSize: 22,
                    fontWeight: 700,
                    fontStyle: "italic",
                    textAlign: "center",
                    textShadow: "0 0 18px rgba(255,255,255,0.3)",
                  }}
                >
                  {insert.subtitle}
                </div>
              )}
            </div>
            {insert.footerLine && (
              <div style={{ ...capsNeon(local, lines.length + 2), marginBottom: "12%", fontSize: 19 }}>
                {insert.footerLine}
              </div>
            )}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  if (insert.layout === "frame-stack-hook") {
    const lines = insert.bodyLines ?? [];
    return (
      <AbsoluteFill style={{ zIndex: 22, pointerEvents: "none", ...gridBackground }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse 75% 50% at 50% 95%, rgba(255,130,40,0.18) 0%, transparent 50%)",
          }}
        />
        <div style={motionStyle}>
          <div
            style={{
              width: `calc(100% - ${margin * 2}%)`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              paddingTop: "14%",
              gap: 12,
            }}
          >
            <div
              style={{
                width: 76,
                height: 76,
                borderRadius: "50%",
                background: "linear-gradient(145deg, #fbbf24, #ea580c)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 36,
                boxShadow: "0 0 28px rgba(234,88,12,0.45)",
                opacity: stagger(local, 0),
              }}
            >
              {insert.iconEmoji ?? "●"}
            </div>
            <div
              style={{
                opacity: stagger(local, 1),
                color: "#fff",
                fontSize: 26,
                fontWeight: 900,
                fontStyle: "italic",
                textShadow: "0 0 16px rgba(255,255,255,0.35)",
              }}
            >
              {insert.title}
            </div>
            {insert.subtitle && (
              <div
                style={{
                  opacity: stagger(local, 2),
                  color: "#ff9100",
                  fontSize: 22,
                  fontWeight: 800,
                  fontStyle: "italic",
                  textShadow: "0 0 18px rgba(255,130,0,0.5)",
                }}
              >
                {insert.subtitle}
              </div>
            )}
            {lines.map((line, i) => (
              <div
                key={i}
                style={{
                  opacity: stagger(local, i + 3),
                  color: i % 2 === 0 ? "#fff" : "#ff9f43",
                  fontSize: i === lines.length - 1 ? 32 : 19,
                  fontWeight: 800,
                  fontStyle: "italic",
                  textAlign: "center",
                  textShadow: "0 0 14px rgba(0,0,0,0.5)",
                  maxWidth: "90%",
                }}
              >
                {line}
              </div>
            ))}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  if (insert.layout === "frame-comparison-row") {
    const cmp =
      insert.comparison ?? {
        leftValue: insert.title,
        leftLabel: "A",
        rightValue: insert.subtitle ?? "—",
        rightLabel: "B",
      };
    return (
      <AbsoluteFill style={{ zIndex: 22, pointerEvents: "none", background: "rgba(6,6,8,0.92)" }}>
        <div style={motionStyle}>
          <div
            style={{
              width: `calc(100% - ${margin * 2}%)`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              marginTop: "-5%",
            }}
          >
            <div style={{ flex: 1, textAlign: "center" }}>
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 900,
                  color: "#fff",
                  opacity: stagger(local, 0),
                  textShadow: "0 2px 20px rgba(0,0,0,0.6)",
                }}
              >
                {cmp.leftValue}
              </div>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: hexToRgba(accentHex, 1),
                  marginTop: 8,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  opacity: stagger(local, 1),
                }}
              >
                {cmp.leftLabel}
              </div>
            </div>
            <div
              style={{
                fontSize: 15,
                fontWeight: 800,
                color: "rgba(255,255,255,0.35)",
                padding: "0 6px",
                opacity: stagger(local, 2),
              }}
            >
              vs
            </div>
            <div style={{ flex: 1, textAlign: "center" }}>
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 900,
                  color: "#fff",
                  opacity: stagger(local, 3),
                  textShadow: "0 2px 20px rgba(0,0,0,0.6)",
                }}
              >
                {cmp.rightValue}
              </div>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: hexToRgba(accentHex, 1),
                  marginTop: 8,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  opacity: stagger(local, 4),
                }}
              >
                {cmp.rightLabel}
              </div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  if (insert.layout === "frame-timeline-mini") {
    const items = insert.timelineItems ?? [];
    if (items.length < 2) {
      return (
        <AbsoluteFill style={{ zIndex: 22, pointerEvents: "none", background: "rgba(0,0,0,0.88)" }}>
          <div style={motionStyle}>
            <div style={{ color: "#fff", fontSize: 22, fontWeight: 800, textAlign: "center", padding: "20%" }}>
              {insert.title}
            </div>
          </div>
        </AbsoluteFill>
      );
    }
    return (
      <AbsoluteFill style={{ zIndex: 22, pointerEvents: "none", background: "rgba(0,0,0,0.88)" }}>
        <div style={motionStyle}>
          <div
            style={{
              width: `calc(100% - ${margin * 2}%)`,
              margin: `${margin}%`,
              marginTop: "18%",
              display: "flex",
              flexDirection: "row",
              gap: 8,
              justifyContent: "center",
              alignItems: "flex-start",
            }}
          >
            {items.map((it, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  minWidth: 0,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  opacity: stagger(local, i),
                }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 8,
                    background: "rgba(255,255,255,0.12)",
                    border: "2px solid rgba(255,255,255,0.25)",
                    marginBottom: 8,
                    boxShadow: "0 6px 16px rgba(0,0,0,0.4)",
                  }}
                />
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 900,
                    color: "#fff",
                    WebkitTextStroke: "1.2px #000",
                    textAlign: "center",
                    lineHeight: 1.2,
                  }}
                >
                  {it.caption}
                </div>
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: "rgba(255,255,255,0.75)",
                    textAlign: "center",
                    marginTop: 4,
                    lineHeight: 1.2,
                  }}
                >
                  {it.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  return null;
};
