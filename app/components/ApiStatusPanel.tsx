"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  loadStoredApiSettings,
  saveStoredApiSettings,
  DEFAULT_API_SETTINGS,
  type StoredApiSettings,
} from "@/lib/api-settings-storage";

type ServiceRow = {
  id: string;
  name: string;
  ok: boolean;
  latencyMs: number | null;
  message: string;
  optional?: boolean;
};

type HealthResponse = {
  services: ServiceRow[];
  checkedAt: string;
};

export function ApiStatusPanel({ className = "" }: { className?: string }) {
  const [settings, setSettings] = useState<StoredApiSettings>(DEFAULT_API_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [services, setServices] = useState<ServiceRow[] | null>(null);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const settingsRef = useRef(settings);

  useEffect(() => {
    setSettings(loadStoredApiSettings());
    setHydrated(true);
  }, []);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const runCheck = useCallback(async () => {
    setLoading(true);
    setError(null);
    const s = settingsRef.current;
    try {
      const res = await fetch("/api/health", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ollamaBaseUrl: s.ollamaBaseUrl || undefined,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as HealthResponse;
      setServices(data.services);
      setCheckedAt(data.checkedAt);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao verificar");
      setServices(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void runCheck();
    const id = window.setInterval(() => void runCheck(), 12_000);
    return () => window.clearInterval(id);
  }, [hydrated, runCheck]);

  const updateOllamaUrl = (ollamaBaseUrl: string) => {
    setSettings((prev) => {
      const next = { ...prev, ollamaBaseUrl };
      saveStoredApiSettings(next);
      return next;
    });
  };

  const statusDot = (row: ServiceRow) => {
    if (loading && !services) return "bg-zinc-500 animate-pulse";
    if (row.ok) return "bg-emerald-500";
    return "bg-red-500";
  };

  return (
    <aside
      className={`rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 text-left ${className}`}
    >
      <div className="flex items-center justify-between gap-2 mb-4">
        <h2 className="text-sm font-semibold text-white tracking-tight">
          APIs e serviços
        </h2>
        <button
          type="button"
          onClick={() => void runCheck()}
          disabled={loading}
          className="text-xs px-3 py-1.5 rounded-lg bg-white/10 text-white/80 hover:bg-white/15 disabled:opacity-50 transition-colors"
        >
          {loading ? "Verificando…" : "Verificar agora"}
        </button>
      </div>

      <p className="text-xs text-white/40 mb-4">
        Atualização automática a cada ~12s. A URL do Ollama fica guardada neste
        navegador (localStorage).
      </p>

      <label className="block mb-5">
        <span className="text-[11px] uppercase tracking-wider text-white/35 font-medium">
          URL base Ollama
        </span>
        <input
          type="url"
          placeholder="http://127.0.0.1:11434"
          value={settings.ollamaBaseUrl}
          onChange={(e) => updateOllamaUrl(e.target.value)}
          className="mt-1 w-full rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-sm text-white placeholder:text-white/25 focus:outline-none focus:ring-1 focus:ring-white/20"
        />
      </label>

      {error && <p className="text-xs text-red-400 mb-3">{error}</p>}

      <ul className="space-y-2.5">
        {(services ?? []).map((row) => (
          <li
            key={row.id}
            className="flex gap-3 items-start rounded-lg bg-black/20 px-3 py-2 border border-white/[0.05]"
          >
            <span
              className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${statusDot(row)}`}
              title={row.ok ? "OK" : "Indisponível"}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-medium text-white/85">{row.name}</span>
                {row.latencyMs != null && (
                  <span className="text-[10px] text-white/30 tabular-nums">{row.latencyMs} ms</span>
                )}
                {row.optional && (
                  <span className="text-[10px] text-white/25">opcional</span>
                )}
              </div>
              <p className="text-xs text-white/45 mt-0.5 break-words">{row.message}</p>
            </div>
          </li>
        ))}
      </ul>

      {checkedAt && (
        <p className="mt-4 text-[10px] text-white/25 tabular-nums">
          Última verificação: {new Date(checkedAt).toLocaleString()}
        </p>
      )}
    </aside>
  );
}
