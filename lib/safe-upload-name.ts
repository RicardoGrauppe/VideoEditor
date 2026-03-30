/**
 * Garante que o nome do ficheiro em uploads/ é só um basename seguro.
 */
export function safeUploadBasename(name: string): string | null {
  if (!name || typeof name !== "string") return null;
  const base = name.replace(/\\/g, "/").split("/").pop() ?? "";
  if (!base || base.includes("..")) return null;
  if (!/^[a-zA-Z0-9._-]+$/.test(base)) return null;
  return base;
}
