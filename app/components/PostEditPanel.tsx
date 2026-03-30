"use client";

import { useCallback, useState } from "react";
import type { VisualPlan, KeywordAnimationId } from "@/lib/visual-plan";
import { KEYWORD_ANIMATIONS } from "@/lib/visual-plan";
import type { EditorOptions, ExtraOverlay } from "@/lib/editor-options";
import type { ProjectSession } from "@/lib/session-types";

type Props = {
  session: ProjectSession;
  visualPlan: VisualPlan;
  onVisualPlanChange: (v: VisualPlan) => void;
  editorOptions: EditorOptions;
  onEditorOptionsChange: (e: EditorOptions) => void;
  onOutputUrl: (url: string) => void;
};

export function PostEditPanel({
  session,
  visualPlan,
  onVisualPlanChange,
  editorOptions,
  onEditorOptionsChange,
  onOutputUrl,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [newAtSec, setNewAtSec] = useState("");
  const [newText, setNewText] = useState("");
  const [newAnim, setNewAnim] = useState<KeywordAnimationId>("spring-pop");
  const [newAccent, setNewAccent] = useState("");

  const reRender = useCallback(async () => {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoFile: session.videoFile,
          words: session.words,
          keywords: session.keywords,
          durationMs: session.durationMs,
          visualPlan,
          editorOptions,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro ao renderizar");
      onOutputUrl(data.outputUrl as string);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }, [session, visualPlan, editorOptions, onOutputUrl]);

  const addExtra = () => {
    const sec = parseFloat(newAtSec.replace(",", "."));
    if (!Number.isFinite(sec) || sec < 0) {
      setErr("Tempo inválido (segundos ≥ 0).");
      return;
    }
    const atMs = Math.min(session.durationMs, Math.round(sec * 1000));
    const text = newText.trim();
    if (!text) {
      setErr("Texto da animação em falta.");
      return;
    }
    const id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `ex-${Date.now()}`;
    const accent = newAccent.trim();
    const entry: ExtraOverlay = {
      id,
      atMs,
      text: text.slice(0, 120),
      animation: newAnim,
      ...(accent && /^#[0-9A-Fa-f]{3,6}$/i.test(accent)
        ? { accentColor: accent.startsWith("#") ? accent : `#${accent}` }
        : {}),
    };
    onEditorOptionsChange({
      ...editorOptions,
      extraAnimations: [...editorOptions.extraAnimations, entry],
    });
    setNewAtSec("");
    setNewText("");
    setNewAccent("");
    setErr(null);
  };

  const removeExtra = (id: string) => {
    onEditorOptionsChange({
      ...editorOptions,
      extraAnimations: editorOptions.extraAnimations.filter((x) => x.id !== id),
    });
  };

  const setKwEffect = (index: number, patch: Partial<{ animation: KeywordAnimationId; accentColor: string }>) => {
    const effects = visualPlan.keywordEffects.map((e, i) =>
      i === index ? { ...e, ...patch } : e
    );
    onVisualPlanChange({ ...visualPlan, keywordEffects: effects });
  };

  const animSelectCls =
    "rounded-lg bg-black/50 border border-white/15 px-2 py-1.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-white/25";

  return (
    <div className="w-full max-w-lg mt-10 rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-left">
      <h2 className="text-lg font-semibold text-white mb-1">Personalizar vídeo</h2>
      <p className="text-xs text-white/40 mb-6">
        Ajusta cores, legendas e animações. Depois clica em renderizar de novo — o áudio e a transcrição mantêm-se; só o vídeo final é regenerado.
      </p>

      <div className="space-y-6">
        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white/35 mb-3">Legendas</h3>
          <label className="flex items-center gap-2 text-sm text-white/80 mb-3">
            <input
              type="checkbox"
              checked={editorOptions.showCaptions}
              onChange={(e) =>
                onEditorOptionsChange({ ...editorOptions, showCaptions: e.target.checked })
              }
              className="rounded border-white/30"
            />
            Mostrar legendas
          </label>
          <label className="flex items-center gap-2 text-sm text-white/80 mb-3">
            <input
              type="checkbox"
              checked={editorOptions.captionShowBackground}
              onChange={(e) =>
                onEditorOptionsChange({ ...editorOptions, captionShowBackground: e.target.checked })
              }
              className="rounded border-white/30"
            />
            Fundo da legenda (caixa / blur)
          </label>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <label className="block text-[11px] text-white/40">
              Cor do texto
              <input
                type="color"
                value={editorOptions.captionTextColor}
                onChange={(e) =>
                  onEditorOptionsChange({ ...editorOptions, captionTextColor: e.target.value })
                }
                className="mt-1 h-9 w-full rounded-lg border border-white/10 cursor-pointer bg-transparent"
              />
            </label>
            <label className="block text-[11px] text-white/40">
              Cor de fundo (base)
              <input
                type="color"
                value={editorOptions.captionBgColor}
                onChange={(e) =>
                  onEditorOptionsChange({ ...editorOptions, captionBgColor: e.target.value })
                }
                disabled={!editorOptions.captionShowBackground}
                className="mt-1 h-9 w-full rounded-lg border border-white/10 cursor-pointer bg-transparent disabled:opacity-35 disabled:cursor-not-allowed"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <label className="block text-[11px] text-white/40">
              Palavras por linha
              <input
                type="number"
                min={1}
                max={12}
                value={editorOptions.captionWordsPerLine}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  const v = Number.isFinite(n) ? Math.min(12, Math.max(1, n)) : editorOptions.captionWordsPerLine;
                  onEditorOptionsChange({ ...editorOptions, captionWordsPerLine: v });
                }}
                className="mt-1 w-full rounded-lg bg-black/50 border border-white/15 px-3 py-2 text-sm text-white"
              />
            </label>
            <label className="block text-[11px] text-white/40">
              Linhas no ecrã
              <input
                type="number"
                min={1}
                max={5}
                value={editorOptions.captionMaxLines}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  const v = Number.isFinite(n) ? Math.min(5, Math.max(1, n)) : editorOptions.captionMaxLines;
                  onEditorOptionsChange({ ...editorOptions, captionMaxLines: v });
                }}
                className="mt-1 w-full rounded-lg bg-black/50 border border-white/15 px-3 py-2 text-sm text-white"
              />
            </label>
          </div>
          <p className="text-[10px] text-white/25 mb-3 -mt-1">
            Máximo {editorOptions.captionWordsPerLine * editorOptions.captionMaxLines} palavras visíveis por
            frase (pausas &gt; 0,5 s começam outra frase). Sem fundo, o texto usa sombra para contraste.
          </p>
          <label className="block text-[11px] text-white/40">
            Estilo da legenda
            <select
              value={visualPlan.captionStyle}
              onChange={(e) =>
                onVisualPlanChange({
                  ...visualPlan,
                  captionStyle: e.target.value as VisualPlan["captionStyle"],
                })
              }
              className={`mt-1 w-full ${animSelectCls}`}
            >
              <option value="default">Padrão</option>
              <option value="bold">Bold</option>
              <option value="minimal">Minimal</option>
            </select>
          </label>
        </section>

        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white/35 mb-2">
            Inserts dinâmicos (vídeo)
          </h3>
          <p className="text-[11px] text-white/30 mb-3">
            Overlays animados gerados pelo plano (título + explicação). Inclui frames padrão{" "}
            <span className="text-white/45">frame-paper-sketch</span>,{" "}
            <span className="text-white/45">frame-neon-brand</span>,{" "}
            <span className="text-white/45">frame-tech-grid</span>,{" "}
            <span className="text-white/45">frame-stack-hook</span>,{" "}
            <span className="text-white/45">frame-comparison-row</span>,{" "}
            <span className="text-white/45">frame-timeline-mini</span> — definidos no JSON do Ollama.
          </p>
          <label className="flex items-center gap-2 text-sm text-white/80 mb-2">
            <input
              type="checkbox"
              checked={editorOptions.showDynamicInserts}
              onChange={(e) =>
                onEditorOptionsChange({ ...editorOptions, showDynamicInserts: e.target.checked })
              }
              className="rounded border-white/30"
            />
            Mostrar inserts pedagógicos animados
          </label>
          {visualPlan.dynamicInserts.length === 0 ? (
            <p className="text-xs text-white/25">
              Nenhum insert dinâmico neste plano (Ollama pode não os ter incluído ou usou só o fallback).
            </p>
          ) : (
            <p className="text-xs text-white/35">
              {visualPlan.dynamicInserts.length} momento(s) no vídeo — re-renderiza para ver alterações.
            </p>
          )}
        </section>

        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white/35 mb-3">Keywords automáticas</h3>
          <label className="flex items-center gap-2 text-sm text-white/80 mb-3">
            <input
              type="checkbox"
              checked={editorOptions.showKeywordBubbles}
              onChange={(e) =>
                onEditorOptionsChange({ ...editorOptions, showKeywordBubbles: e.target.checked })
              }
              className="rounded border-white/30"
            />
            Mostrar bolhas de keywords
          </label>
          {session.keywords.length === 0 ? (
            <p className="text-xs text-white/30">Nenhuma keyword neste vídeo.</p>
          ) : (
            <ul className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {session.keywords.map((kw, i) => (
                <li
                  key={i}
                  className="flex flex-wrap items-center gap-2 rounded-lg bg-black/30 px-3 py-2 border border-white/[0.06]"
                >
                  <span className="text-xs text-white/50 truncate max-w-[120px]" title={kw.text}>
                    {kw.text}
                  </span>
                  <select
                    value={visualPlan.keywordEffects[i]?.animation ?? "spring-pop"}
                    onChange={(e) =>
                      setKwEffect(i, { animation: e.target.value as KeywordAnimationId })
                    }
                    className={animSelectCls}
                  >
                    {KEYWORD_ANIMATIONS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                  <input
                    type="color"
                    title="Cor do fundo da bolha"
                    value={
                      visualPlan.keywordEffects[i]?.accentColor?.slice(0, 7) ?? "#ffffff"
                    }
                    onChange={(e) => setKwEffect(i, { accentColor: e.target.value })}
                    className="h-8 w-10 rounded border border-white/10 cursor-pointer bg-transparent"
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        {(visualPlan.creativeInserts?.length ?? 0) > 0 && (
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white/35 mb-2">
              Ideias de inserts (IA)
            </h3>
            <p className="text-[11px] text-white/30 mb-3">
              Roteiro sugerido pelo Ollama: conselhos pedagógicos e como aproximar no Remotion ou em pós-produção.
              Os overlays já renderizados vêm de <span className="text-white/45">complementaryOverlays</span>; isto
              orienta refinamentos e gravações extra.
            </p>
            <ul className="space-y-3 max-h-56 overflow-y-auto pr-1 border border-white/[0.06] rounded-xl p-3 bg-black/20">
              {visualPlan.creativeInserts.map((ins, i) => (
                <li
                  key={i}
                  className="text-xs text-white/70 border-b border-white/[0.06] last:border-0 pb-3 last:pb-0"
                >
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-[10px] uppercase tracking-wider text-violet-300/90 font-semibold">
                      {ins.category.replace(/-/g, " ")}
                    </span>
                    {ins.anchorMs != null && (
                      <span className="text-white/35 tabular-nums">~{(ins.anchorMs / 1000).toFixed(1)}s</span>
                    )}
                  </div>
                  <p className="text-white/85 font-medium mb-1">{ins.title}</p>
                  <p className="text-white/55 leading-relaxed mb-1.5">{ins.description}</p>
                  <p className="text-white/40 leading-relaxed italic">{ins.remotionHint}</p>
                  {ins.anchorPhrase && (
                    <p className="text-white/30 mt-1.5 text-[11px]">Âncora: &ldquo;{ins.anchorPhrase}&rdquo;</p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white/35 mb-3">Vídeo e barra</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-[11px] text-white/40">
              Movimento (Ken Burns)
              <select
                value={visualPlan.videoMotion}
                onChange={(e) =>
                  onVisualPlanChange({
                    ...visualPlan,
                    videoMotion: e.target.value as VisualPlan["videoMotion"],
                  })
                }
                className={`mt-1 w-full ${animSelectCls}`}
              >
                <option value="none">Nenhum</option>
                <option value="subtle">Subtil</option>
                <option value="medium">Médio</option>
              </select>
            </label>
            <label className="block text-[11px] text-white/40">
              Vinheta
              <select
                value={visualPlan.vignette}
                onChange={(e) =>
                  onVisualPlanChange({
                    ...visualPlan,
                    vignette: e.target.value as VisualPlan["vignette"],
                  })
                }
                className={`mt-1 w-full ${animSelectCls}`}
              >
                <option value="light">Leve</option>
                <option value="medium">Média</option>
                <option value="heavy">Forte</option>
              </select>
            </label>
            <label className="block text-[11px] text-white/40">
              Barra de progresso (estilo)
              <select
                value={visualPlan.progressBar}
                onChange={(e) =>
                  onVisualPlanChange({
                    ...visualPlan,
                    progressBar: e.target.value as VisualPlan["progressBar"],
                  })
                }
                className={`mt-1 w-full ${animSelectCls}`}
              >
                <option value="default">Fina</option>
                <option value="thick">Grossa</option>
                <option value="hidden">Escondida (plano)</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm text-white/80 mt-5">
              <input
                type="checkbox"
                checked={editorOptions.showProgressBar}
                onChange={(e) =>
                  onEditorOptionsChange({ ...editorOptions, showProgressBar: e.target.checked })
                }
                className="rounded border-white/30"
              />
              Mostrar barra
            </label>
          </div>
        </section>

        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white/35 mb-2">
            Animações extra
          </h3>
          <p className="text-[11px] text-white/30 mb-3">
            Bolhas adicionais num instante do vídeo (mesmos estilos das keywords).
          </p>
          <div className="flex flex-wrap gap-2 items-end mb-3">
            <label className="text-[11px] text-white/40">
              Tempo (s)
              <input
                type="text"
                inputMode="decimal"
                placeholder="12.5"
                value={newAtSec}
                onChange={(e) => setNewAtSec(e.target.value)}
                className="mt-1 block w-20 rounded-lg bg-black/40 border border-white/15 px-2 py-1.5 text-sm text-white"
              />
            </label>
            <label className="text-[11px] text-white/40 flex-1 min-w-[120px]">
              Texto
              <input
                type="text"
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                maxLength={120}
                className="mt-1 w-full rounded-lg bg-black/40 border border-white/15 px-2 py-1.5 text-sm text-white"
              />
            </label>
            <select
              value={newAnim}
              onChange={(e) => setNewAnim(e.target.value as KeywordAnimationId)}
              className={animSelectCls}
            >
              {KEYWORD_ANIMATIONS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="# cor"
              value={newAccent}
              onChange={(e) => setNewAccent(e.target.value)}
              className="w-24 rounded-lg bg-black/40 border border-white/15 px-2 py-1.5 text-sm text-white"
            />
            <button
              type="button"
              onClick={addExtra}
              className="px-3 py-2 rounded-lg bg-white/15 text-white text-sm hover:bg-white/20"
            >
              Adicionar
            </button>
          </div>

          {editorOptions.extraAnimations.length === 0 ? (
            <p className="text-xs text-white/25 py-2 border border-dashed border-white/10 rounded-lg text-center">
              Nenhuma animação extra — usa o formulário acima.
            </p>
          ) : (
            <ul className="space-y-2 max-h-36 overflow-y-auto">
              {editorOptions.extraAnimations.map((ex) => (
                <li
                  key={ex.id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-black/35 px-3 py-2 text-xs text-white/70 border border-white/[0.06]"
                >
                  <span>
                    <span className="text-white/40 tabular-nums">{(ex.atMs / 1000).toFixed(2)}s</span>{" "}
                    · {ex.animation} · {ex.text}
                    {ex.accentColor && (
                      <span className="text-white/35 ml-1">({ex.accentColor})</span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeExtra(ex.id)}
                    className="text-red-400/90 hover:text-red-300 shrink-0"
                  >
                    Remover
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {err && <p className="mt-4 text-sm text-red-400">{err}</p>}

      <button
        type="button"
        disabled={busy}
        onClick={() => void reRender()}
        className="mt-6 w-full py-3 rounded-xl bg-emerald-600/90 text-white font-semibold text-sm hover:bg-emerald-500 disabled:opacity-50 transition-colors"
      >
        {busy ? "A renderizar…" : "Renderizar de novo com estas opções"}
      </button>
    </div>
  );
}
