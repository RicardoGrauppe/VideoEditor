export const API_SETTINGS_STORAGE_KEY = "video-editor-api-settings";

export type StoredApiSettings = {
  ollamaBaseUrl: string;
};

export const DEFAULT_API_SETTINGS: StoredApiSettings = {
  ollamaBaseUrl: "http://127.0.0.1:11434",
};

export function loadStoredApiSettings(): StoredApiSettings {
  if (typeof window === "undefined") return DEFAULT_API_SETTINGS;
  try {
    const raw = localStorage.getItem(API_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_API_SETTINGS;
    const p = JSON.parse(raw) as Record<string, unknown>;
    const url =
      typeof p.ollamaBaseUrl === "string" && p.ollamaBaseUrl.trim()
        ? p.ollamaBaseUrl.trim()
        : DEFAULT_API_SETTINGS.ollamaBaseUrl;
    return { ollamaBaseUrl: url };
  } catch {
    return DEFAULT_API_SETTINGS;
  }
}

export function saveStoredApiSettings(s: StoredApiSettings) {
  try {
    localStorage.setItem(API_SETTINGS_STORAGE_KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}
