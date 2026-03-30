/**
 * Keyword extraction from transcript.
 *
 * Strategy 1 (default): smart heuristic — extracts high-value phrases
 *   based on position, frequency and stop-word filtering. Zero AI needed.
 *
 * Strategy 2 (optional): Ollama local LLM — if Ollama is running locally,
 *   uses a small model (e.g. llama3.2, phi3) for smarter extraction.
 *   Falls back to heuristic automatically.
 */

import type { WordTimestamp } from "./transcribe";
import { safeOllamaOrigin } from "./health-checks";

export type KeywordMoment = {
  at: number;      // frame number (at 30fps)
  text: string;    // overlay text to show
};

// ---------------------------------------------------------------------------
// Portuguese stop words
// ---------------------------------------------------------------------------
const STOP_WORDS = new Set([
  "a","o","as","os","um","uma","uns","umas","de","do","da","dos","das",
  "em","no","na","nos","nas","por","para","com","sem","sob","sobre",
  "que","se","não","mais","mas","ou","e","é","são","foi","ser","ter",
  "eu","tu","ele","ela","nós","você","eles","elas","me","te","lhe",
  "isso","isto","aquilo","este","esta","esse","essa","aquele","aquela",
  "meu","minha","seu","sua","nosso","nossa","quando","como","muito",
  "já","aqui","ali","então","também","só","bem","tudo","nada","outro",
  "aí","né","vai","vou","vem","está","estou","ia","foi","tem","vamos",
  "pra","pro","num","numa","pela","pelo","pelos","pelas","até","desde",
]);

// ---------------------------------------------------------------------------
// Heuristic extraction
// ---------------------------------------------------------------------------
function extractHeuristic(words: WordTimestamp[], fps: number): KeywordMoment[] {
  const fullText = words.map(w => w.text).join(" ");
  const sentences = fullText.split(/[.!?]+/).filter(s => s.trim().length > 10);

  // Score each sentence by content word density
  const scored = sentences.map(sentence => {
    const tokens = sentence.toLowerCase().match(/[a-záàâãéêíóôõúüç]+/g) ?? [];
    const content = tokens.filter(t => !STOP_WORDS.has(t) && t.length > 3);
    return { sentence: sentence.trim(), score: content.length };
  });

  // Pick top sentences, spread across the video
  scored.sort((a, b) => b.score - a.score);
  const topSentences = scored.slice(0, 5).map(s => s.sentence);

  // Find the approximate frame for each selected sentence
  const moments: KeywordMoment[] = [];
  for (const sentence of topSentences) {
    const firstWord = sentence.split(" ")[0].toLowerCase();
    const match = words.find(w => w.text.toLowerCase().startsWith(firstWord));
    if (!match) continue;

    const frame = Math.round((match.startMs / 1000) * fps);
    // Cap the text length for the overlay
    const display = sentence.length > 45 ? sentence.slice(0, 45).trim() + "…" : sentence;
    moments.push({ at: frame, text: display });
  }

  // Sort by time and deduplicate (keep at least 120 frames apart)
  moments.sort((a, b) => a.at - b.at);
  const deduped: KeywordMoment[] = [];
  let lastAt = -200;
  for (const m of moments) {
    if (m.at - lastAt >= 120) {
      deduped.push(m);
      lastAt = m.at;
    }
  }

  return deduped;
}

// ---------------------------------------------------------------------------
// Optional Ollama extraction
// ---------------------------------------------------------------------------
const DEFAULT_OLLAMA = "http://127.0.0.1:11434";

async function extractWithOllama(
  transcript: string,
  words: WordTimestamp[],
  fps: number,
  ollamaBaseUrl: string
): Promise<KeywordMoment[] | null> {
  const origin =
    safeOllamaOrigin(ollamaBaseUrl) ?? safeOllamaOrigin(DEFAULT_OLLAMA);
  if (!origin) return null;

  try {
    const res = await fetch(`${origin}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "llama3.2",
        prompt: `Analise esta transcrição de vídeo e extraia exatamente 5 frases-chave impactantes que engajariam o espectador. Responda APENAS com JSON no formato: [{"text": "frase aqui"}, ...]. Máximo 45 caracteres por frase. Transcrição: "${transcript.slice(0, 2000)}"`,
        stream: false,
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) return null;
    const data = await res.json();
    const raw = data.response as string;

    const jsonMatch = raw.match(/\[[\s\S]+\]/);
    if (!jsonMatch) return null;

    const parsed: { text: string }[] = JSON.parse(jsonMatch[0]);
    const moments: KeywordMoment[] = [];

    // Distribute the LLM phrases evenly across the video
    const totalFrames = Math.round((words[words.length - 1].endMs / 1000) * fps);
    const step = Math.floor(totalFrames / (parsed.length + 1));

    parsed.forEach((item, i) => {
      moments.push({ at: step * (i + 1), text: item.text });
    });

    return moments;
  } catch {
    return null; // Ollama not running, fallback to heuristic
  }
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------
export type ExtractKeywordsOptions = {
  ollamaBaseUrl?: string;
};

export async function extractKeywords(
  words: WordTimestamp[],
  fps = 30,
  options?: ExtractKeywordsOptions
): Promise<KeywordMoment[]> {
  const transcript = words.map(w => w.text).join(" ");
  const ollamaUrl = options?.ollamaBaseUrl ?? DEFAULT_OLLAMA;

  console.log("[Keywords] Trying Ollama...");
  const ollamaResult = await extractWithOllama(transcript, words, fps, ollamaUrl);
  if (ollamaResult && ollamaResult.length > 0) {
    console.log(`[Keywords] Ollama extracted ${ollamaResult.length} moments.`);
    return ollamaResult;
  }

  console.log("[Keywords] Using heuristic extraction...");
  const result = extractHeuristic(words, fps);
  console.log(`[Keywords] Extracted ${result.length} moments.`);
  return result;
}
