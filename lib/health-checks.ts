import { execFile } from "child_process";
import { promisify } from "util";
import fs from "fs";
import path from "path";
import ffmpegStatic from "ffmpeg-static";

const execFileAsync = promisify(execFile);

export type ServiceStatus = {
  id: string;
  name: string;
  ok: boolean;
  latencyMs: number | null;
  message: string;
  optional?: boolean;
};

const HF_MODEL_INFO =
  "https://huggingface.co/api/models/onnx-community/whisper-small";
const DEFAULT_OLLAMA = "http://127.0.0.1:11434";

function isAllowedOllamaUrl(raw: string): string | null {
  try {
    const u = new URL(raw);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    const host = u.hostname.toLowerCase();
    if (host !== "127.0.0.1" && host !== "localhost") return null;
    return u.origin;
  } catch {
    return null;
  }
}

/** Apenas localhost — evita SSRF se a URL vier do cliente. */
export function safeOllamaOrigin(raw: string | null | undefined): string | null {
  if (!raw?.trim()) return null;
  return isAllowedOllamaUrl(raw.trim());
}

async function timedFetch(
  url: string,
  init: RequestInit & { timeoutMs?: number } = {}
): Promise<{ ok: boolean; status: number; latencyMs: number; error?: string }> {
  const { timeoutMs: customTimeout, ...rest } = init;
  const timeoutMs = customTimeout ?? 8000;
  const start = performance.now();
  try {
    const res = await fetch(url, {
      ...rest,
      signal: AbortSignal.timeout(timeoutMs),
    });
    const latencyMs = Math.round(performance.now() - start);
    return { ok: res.ok, status: res.status, latencyMs };
  } catch (e) {
    const latencyMs = Math.round(performance.now() - start);
    return {
      ok: false,
      status: 0,
      latencyMs,
      error: e instanceof Error ? e.message : "Erro de rede",
    };
  }
}

export async function checkFfmpeg(ffmpegPath: string | null): Promise<ServiceStatus> {
  const start = performance.now();
  if (!ffmpegPath || !fs.existsSync(ffmpegPath)) {
    return {
      id: "ffmpeg",
      name: "FFmpeg (áudio)",
      ok: false,
      latencyMs: null,
      message: "Binário não encontrado",
    };
  }
  try {
    await execFileAsync(ffmpegPath, ["-version"], { timeout: 5000 });
    const latencyMs = Math.round(performance.now() - start);
    return {
      id: "ffmpeg",
      name: "FFmpeg (áudio)",
      ok: true,
      latencyMs,
      message: "Pronto para extrair áudio",
    };
  } catch (e) {
    return {
      id: "ffmpeg",
      name: "FFmpeg (áudio)",
      ok: false,
      latencyMs: Math.round(performance.now() - start),
      message: e instanceof Error ? e.message : "Falha ao executar ffmpeg",
    };
  }
}

export async function checkHuggingFaceHub(): Promise<ServiceStatus> {
  const r = await timedFetch(HF_MODEL_INFO, { method: "GET", timeoutMs: 8000 });
  const reachable = !r.error && r.status > 0 && r.status < 500;
  return {
    id: "huggingface_hub",
    name: "Hugging Face Hub",
    ok: reachable,
    latencyMs: r.latencyMs,
    message: reachable
      ? "Alcance à API (modelo Whisper do projeto)"
      : r.error ?? `Sem conexão ou erro HTTP ${r.status}`,
  };
}

export async function checkOllama(baseUrl: string): Promise<ServiceStatus> {
  const origin =
    safeOllamaOrigin(baseUrl) ?? safeOllamaOrigin(DEFAULT_OLLAMA);
  if (!origin) {
    return {
      id: "ollama",
      name: "Ollama",
      ok: false,
      latencyMs: null,
      message: "URL permitida apenas para 127.0.0.1 ou localhost",
      optional: true,
    };
  }
  const r = await timedFetch(`${origin}/api/tags`, { method: "GET", timeoutMs: 5000 });
  return {
    id: "ollama",
    name: "Ollama",
    ok: r.ok,
    latencyMs: r.latencyMs,
    message: r.ok ? "API local respondendo" : r.error ?? "Serviço parado ou inacessível",
    optional: true,
  };
}

export type HealthCheckOptions = {
  ollamaBaseUrl?: string;
};

export async function runHealthChecks(
  opts: HealthCheckOptions,
  ffmpegPath: string | null
): Promise<ServiceStatus[]> {
  return Promise.all([
    checkFfmpeg(ffmpegPath),
    checkHuggingFaceHub(),
    checkOllama(opts.ollamaBaseUrl ?? DEFAULT_OLLAMA),
  ]);
}

export function resolveFfmpegPath(): string | null {
  const p = ffmpegStatic;
  return p && typeof p === "string" ? path.resolve(p) : null;
}
