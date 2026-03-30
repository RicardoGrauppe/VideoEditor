"use client";

import { useRef, useState, useCallback } from "react";
import { ApiStatusPanel } from "./components/ApiStatusPanel";
import { PostEditPanel } from "./components/PostEditPanel";
import { loadStoredApiSettings } from "@/lib/api-settings-storage";
import type { ProjectSession } from "@/lib/session-types";
import type { VisualPlan } from "@/lib/visual-plan";
import { validateAndNormalizeVisualPlan } from "@/lib/visual-plan";
import type { EditorOptions } from "@/lib/editor-options";
import { DEFAULT_EDITOR_OPTIONS } from "@/lib/editor-options";

type Stage =
  | "idle"
  | "uploading"
  | "transcribing"
  | "keywords"
  | "directing"
  | "rendering"
  | "done"
  | "error";

const STAGE_LABELS: Record<Stage, string> = {
  idle:         "Solte seu vídeo aqui",
  uploading:    "Enviando vídeo…",
  transcribing: "Transcrevendo com Whisper…",
  keywords:     "Keywords (Ollama)…",
  directing:    "Plano visual (IA)…",
  rendering:    "Renderizando com Remotion…",
  done:         "Pronto!",
  error:        "Algo deu errado",
};

const STAGE_ORDER: Stage[] = [
  "uploading",
  "transcribing",
  "keywords",
  "directing",
  "rendering",
  "done",
];

export default function Home() {
  const [stage, setStage]       = useState<Stage>("idle");
  const [dragging, setDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [error, setError]       = useState<string | null>(null);
  const [stats, setStats]       = useState<{ words: number; keywords: number; durationMs: number } | null>(null);
  const [directorNotes, setDirectorNotes] = useState("");
  const [project, setProject]   = useState<ProjectSession | null>(null);
  const [visualPlan, setVisualPlan] = useState<VisualPlan | null>(null);
  const [editorOptions, setEditorOptions] = useState<EditorOptions>(DEFAULT_EDITOR_OPTIONS);
  const inputRef = useRef<HTMLInputElement>(null);

  const pickVideoFile = useCallback((file: File | undefined | null) => {
    if (["uploading", "transcribing", "keywords", "directing", "rendering"].includes(stage)) return;
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      setError("Só aceito arquivos de vídeo (.mp4, .mov, .webm…)");
      setStage("error");
      return;
    }
    setError(null);
    setOutputUrl(null);
    setStats(null);
    setProject(null);
    setVisualPlan(null);
    setEditorOptions(DEFAULT_EDITOR_OPTIONS);
    setSelectedFile(file);
    setStage("idle");
  }, [stage]);

  const processFile = useCallback(async (file: File) => {
    if (!file.type.startsWith("video/")) {
      setError("Só aceito arquivos de vídeo (.mp4, .mov, .webm…)");
      setStage("error");
      return;
    }

    setOutputUrl(null);
    setError(null);
    setStats(null);
    setProject(null);
    setVisualPlan(null);
    setEditorOptions(DEFAULT_EDITOR_OPTIONS);

    // Simulate stage progression while the request is running
    setStage("uploading");
    const stageTimer = setTimeout(() => setStage("transcribing"), 3000);
    const stageTimer2 = setTimeout(() => setStage("keywords"), 18000);
    const stageTimer3 = setTimeout(() => setStage("directing"), 28000);
    const stageTimer4 = setTimeout(() => setStage("rendering"), 40000);

    const form = new FormData();
    form.append("video", file);
    form.append("ollamaBaseUrl", loadStoredApiSettings().ollamaBaseUrl);
    form.append("directorNotes", directorNotes);

    try {
      const res = await fetch("/api/process", { method: "POST", body: form });
      clearTimeout(stageTimer);
      clearTimeout(stageTimer2);
      clearTimeout(stageTimer3);
      clearTimeout(stageTimer4);

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Erro desconhecido");
      }

      const data = await res.json();
      setOutputUrl(data.outputUrl);
      setStats({ words: data.wordCount, keywords: data.keywordCount, durationMs: data.durationMs });
      if (
        typeof data.videoFile === "string" &&
        Array.isArray(data.words) &&
        Array.isArray(data.keywords) &&
        data.visualPlan
      ) {
        setProject({
          videoFile: data.videoFile,
          words: data.words,
          keywords: data.keywords,
          durationMs: typeof data.durationMs === "number" ? data.durationMs : 30000,
        });
        setVisualPlan(
          validateAndNormalizeVisualPlan(
            data.visualPlan,
            data.keywords.length,
            typeof data.durationMs === "number" ? data.durationMs : 30000
          )
        );
        setEditorOptions(DEFAULT_EDITOR_OPTIONS);
      }
      setStage("done");
      setSelectedFile(null);
    } catch (e) {
      clearTimeout(stageTimer);
      clearTimeout(stageTimer2);
      clearTimeout(stageTimer3);
      clearTimeout(stageTimer4);
      setError(String(e));
      setStage("error");
    }
  }, [directorNotes]);

  const startProcessing = useCallback(() => {
    if (!selectedFile) return;
    void processFile(selectedFile);
  }, [selectedFile, processFile]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    pickVideoFile(e.dataTransfer.files[0]);
  }, [pickVideoFile]);

  const onFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    pickVideoFile(e.target.files?.[0] ?? null);
    e.target.value = "";
  }, [pickVideoFile]);

  const isProcessing = [
    "uploading",
    "transcribing",
    "keywords",
    "directing",
    "rendering",
  ].includes(stage);

  return (
    <main className="min-h-screen bg-[#060606] flex flex-col items-center p-6 sm:p-8 font-sans">
      <div className="w-full max-w-5xl flex flex-col lg:flex-row gap-10 lg:gap-12 items-stretch lg:items-start justify-center">
        <div className="flex-1 flex flex-col items-center min-w-0">
      {/* Header */}
      <div className="mb-10 text-center w-full">
        <h1 className="text-4xl font-semibold tracking-tight text-white mb-2">
          Video Editor
        </h1>
        <p className="text-zinc-500 text-base">
          IA local · Whisper + Remotion · Sem cloud
        </p>
      </div>

      <div className="w-full max-w-lg mb-6">
        <label className="block text-left">
          <span className="text-xs font-medium text-white/40 uppercase tracking-wider">
            Instruções de estilo (opcional, antes de iniciar)
          </span>
          <textarea
            value={directorNotes}
            onChange={(e) => setDirectorNotes(e.target.value)}
            disabled={isProcessing}
            rows={3}
            maxLength={2000}
            placeholder="Ex.: estilo dinâmico estilo TikTok, cores quentes, animações marcantes nas keywords…"
            className="mt-2 w-full rounded-xl bg-white/[0.04] border border-white/10 px-4 py-3 text-sm text-white/90 placeholder:text-white/25 focus:outline-none focus:ring-1 focus:ring-white/20 disabled:opacity-40 resize-y min-h-[88px]"
          />
        </label>
        <p className="text-[11px] text-white/25 mt-1.5 text-left">
          Usado pelo Ollama para gerar um plano visual (JSON) para o Remotion. Se o Ollama estiver parado, usa-se o estilo padrão.
        </p>
      </div>

      {/* Drop zone */}
      <div
        className={`
          relative w-full max-w-lg aspect-video rounded-2xl border-2 transition-all duration-200 cursor-pointer
          flex flex-col items-center justify-center gap-4
          ${dragging
            ? "border-white bg-white/5 scale-[1.01]"
            : stage === "error"
            ? "border-red-500/40 bg-red-500/5"
            : stage === "done"
            ? "border-emerald-500/40 bg-emerald-500/5"
            : "border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.05]"}
        `}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => {
          if (isProcessing) return;
          inputRef.current?.click();
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={onFileChange}
        />

        {/* Icon */}
        <div className="text-5xl select-none">
          {stage === "done" ? "✅" : stage === "error" ? "❌" : isProcessing ? "⚙️" : selectedFile ? "📎" : "🎬"}
        </div>

        {/* Label */}
        <p className="text-white/70 text-lg font-medium text-center px-2">
          {stage === "idle" && selectedFile
            ? "Vídeo carregado"
            : STAGE_LABELS[stage]}
        </p>

        {stage === "idle" && selectedFile && (
          <div
            className="flex flex-col items-center gap-3 w-full max-w-xs px-4"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-white/45 text-xs truncate w-full text-center" title={selectedFile.name}>
              {selectedFile.name}
            </p>
            <button
              type="button"
              onClick={() => startProcessing()}
              className="w-full py-3 rounded-xl bg-white text-black font-semibold text-sm hover:bg-zinc-200 transition-colors"
            >
              Iniciar edição
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedFile(null);
                setError(null);
              }}
              className="text-xs text-white/35 hover:text-white/55 transition-colors"
            >
              Escolher outro vídeo
            </button>
          </div>
        )}

        {stage === "error" && selectedFile && (
          <div className="flex flex-col items-center gap-2" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => void processFile(selectedFile)}
              className="px-6 py-2.5 rounded-xl bg-white/15 text-white text-sm font-medium hover:bg-white/20 transition-colors"
            >
              Tentar novamente
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedFile(null);
                setStage("idle");
                setError(null);
              }}
              className="text-xs text-white/35 hover:text-white/55"
            >
              Escolher outro vídeo
            </button>
          </div>
        )}

        {/* Stage progress dots */}
        {isProcessing && (
          <div className="flex items-center gap-2 mt-1">
            {STAGE_ORDER.slice(0, -1).map((s) => {
              const idx   = STAGE_ORDER.indexOf(s);
              const cur   = STAGE_ORDER.indexOf(stage);
              const done  = idx < cur;
              const active = idx === cur;
              return (
                <div key={s} className="flex items-center gap-2">
                  <div className={`
                    w-2 h-2 rounded-full transition-all
                    ${done ? "bg-white" : active ? "bg-white animate-pulse" : "bg-white/20"}
                  `} />
                  {idx < STAGE_ORDER.length - 2 && (
                    <div className={`w-6 h-px ${done ? "bg-white/40" : "bg-white/10"}`} />
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Sub-label */}
        <p className="text-white/30 text-sm text-center px-3">
          {stage === "idle" && !selectedFile && "ou clique para escolher um vídeo"}
          {stage === "idle" && selectedFile && "Podes preencher as instruções de estilo acima (opcional) antes de iniciar."}
          {stage === "transcribing" && "modelo Whisper rodando localmente…"}
          {stage === "keywords" && "Ollama a extrair frases-chave…"}
          {stage === "directing" && "Ollama define plano visual, overlays e ideias de inserts…"}
          {stage === "rendering" && "renderizando frame a frame…"}
          {stage === "error" && error}
        </p>
      </div>

      {/* Stats + Download */}
      {stage === "done" && outputUrl && (
        <div className="mt-8 flex flex-col items-center gap-6 w-full max-w-lg">
          {stats && (
            <div className="flex gap-6 text-sm text-white/50">
              <span><span className="text-white font-medium">{stats.words}</span> palavras transcritas</span>
              <span><span className="text-white font-medium">{stats.keywords}</span> keywords</span>
              <span><span className="text-white font-medium">{(stats.durationMs / 1000).toFixed(1)}s</span> duração</span>
            </div>
          )}

          <div className="w-full">
            <p className="text-center text-xs font-medium uppercase tracking-wider text-white/35 mb-3">
              Pré-visualização do resultado
            </p>
            <video
              key={outputUrl}
              src={outputUrl}
              controls
              playsInline
              preload="metadata"
              className="w-full max-h-[min(75vh,720px)] rounded-2xl border border-white/12 bg-black object-contain shadow-[0_0_0_1px_rgba(255,255,255,0.06)] mx-auto"
            />
            <p className="text-center text-[11px] text-white/25 mt-2">
              Confere o vídeo antes de descarregar. Ao renderizar de novo, a pré-visualização atualiza.
            </p>
          </div>

          <a
            href={outputUrl}
            download
            className="flex items-center gap-2 px-8 py-3 bg-white text-black font-semibold rounded-full text-base hover:bg-zinc-200 transition-colors"
          >
            ↓ Baixar vídeo editado
          </a>

          {project && visualPlan && (
            <PostEditPanel
              session={project}
              visualPlan={visualPlan}
              onVisualPlanChange={setVisualPlan}
              editorOptions={editorOptions}
              onEditorOptionsChange={setEditorOptions}
              onOutputUrl={(url) => setOutputUrl(url)}
            />
          )}

          <button
            onClick={() => {
              setStage("idle");
              setSelectedFile(null);
              setOutputUrl(null);
              setStats(null);
              setProject(null);
              setVisualPlan(null);
              setEditorOptions(DEFAULT_EDITOR_OPTIONS);
            }}
            className="text-white/30 text-sm hover:text-white/60 transition-colors"
          >
            Processar outro vídeo
          </button>
        </div>
      )}

      {/* AI badges */}
      <div className="mt-14 flex gap-3 flex-wrap justify-center">
        {[
          { icon: "🤗", label: "Whisper local", desc: "onnx-community/whisper-small" },
          { icon: "🦙", label: "Ollama", desc: "keywords + plano + inserts" },
          { icon: "🎬", label: "Remotion", desc: "render programático" },
        ].map((b) => (
          <div key={b.label} className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.04] border border-white/[0.06]">
            <span>{b.icon}</span>
            <div>
              <span className="text-white/70 text-xs font-medium">{b.label}</span>
              <span className="text-white/30 text-xs ml-2">{b.desc}</span>
            </div>
          </div>
        ))}
      </div>
        </div>

        {stage !== "done" && (
          <ApiStatusPanel className="w-full lg:w-[min(100%,20rem)] lg:sticky lg:top-8 self-start" />
        )}
      </div>
    </main>
  );
}
