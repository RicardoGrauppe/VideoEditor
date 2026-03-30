/** Dados guardados no cliente após /api/process para re-render (sem plano visual — esse estado é à parte). */
export type SessionWord = {
  text: string;
  startMs: number;
  endMs: number;
};

export type SessionKeyword = {
  at: number;
  text: string;
};

export type ProjectSession = {
  videoFile: string;
  words: SessionWord[];
  keywords: SessionKeyword[];
  durationMs: number;
};
