/**
 * After keywords, asks a local LLM (Ollama) for a structured VisualPlan JSON.
 * Falls back to defaults when Ollama is down or JSON is invalid.
 */

import type { KeywordMoment } from "./extract-keywords";
import { safeOllamaOrigin } from "./health-checks";
import {
  validateAndNormalizeVisualPlan,
  buildDefaultVisualPlan,
  ensureDefaultPedagogicalLayers,
  KEYWORD_ANIMATIONS,
  COMPLEMENTARY_OVERLAY_KINDS,
  INSERT_CATEGORIES,
  DYNAMIC_INSERT_LAYOUTS,
  DYNAMIC_INSERT_ENTRANCES,
  type VisualPlan,
  type PlanWordRef,
} from "./visual-plan";

const DEFAULT_OLLAMA = "http://127.0.0.1:11434";

export type GenerateVisualPlanOptions = {
  ollamaBaseUrl?: string;
  /** Preferências do utilizador (estilo, vibe) */
  directorNotes?: string;
  /** Duração do vídeo em ms — para posicionar overlays no tempo */
  durationMs?: number;
  /** Palavras com tempo — para inserts de fallback alinhados à fala */
  words?: PlanWordRef[];
  /** FPS das keywords (defeito 30) */
  fps?: number;
};

function extractJsonObject(text: string): unknown | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1)) as unknown;
  } catch {
    return null;
  }
}

export async function generateVisualPlan(
  transcript: string,
  keywords: KeywordMoment[],
  opts: GenerateVisualPlanOptions = {}
): Promise<VisualPlan> {
  const n = keywords.length;
  const videoDurationMs = Math.max(3000, opts.durationMs ?? 60_000);
  const fps = opts.fps ?? 30;

  const finalize = (plan: VisualPlan): VisualPlan =>
    ensureDefaultPedagogicalLayers(plan, {
      keywords,
      transcript,
      words: opts.words ?? [],
      durationMs: videoDurationMs,
      fps,
    });

  const fallback = () => finalize(buildDefaultVisualPlan(n));

  const origin =
    safeOllamaOrigin(opts.ollamaBaseUrl) ?? safeOllamaOrigin(DEFAULT_OLLAMA);
  if (!origin) {
    console.log("[VisualPlan] No valid Ollama URL, using defaults + inserts de fallback.");
    return fallback();
  }

  const keywordLines = keywords
    .map((kw, i) => `  ${i}: texto="${kw.text.replace(/"/g, "'")}" (frame ${kw.at})`)
    .join("\n");

  const notes = (opts.directorNotes ?? "").trim().slice(0, 2000);
  const notesBlock = notes
    ? `\nPreferências do utilizador (obedece quando fizer sentido):\n${notes}\n`
    : "";

  const animList = KEYWORD_ANIMATIONS.join(", ");
  const overlayKinds = COMPLEMENTARY_OVERLAY_KINDS.join(", ");
  const durSec = (videoDurationMs / 1000).toFixed(1);

  const insertCats = INSERT_CATEGORIES.join(", ");
  const dynLayouts = DYNAMIC_INSERT_LAYOUTS.join(", ");
  const dynEntrances = DYNAMIC_INSERT_ENTRANCES.join(", ");

  const prompt = `És um diretor pedagógico e de motion graphics para vídeo VERTICAL 9:16 (TikTok, Reels, Shorts).

Objetivo: tornar o vídeo mais EXPLICATIVO e DINÂMICO com inserts bem definidos — adaptados a ESTE conteúdo (não uses um roteiro genérico nem copiês exemplos de outros temas).

Este passo corre DEPOIS das keywords fixas. Tens CINCO entregas no mesmo JSON:

(1) keywordEffects — EXATAMENTE ${n} entradas (índice 0..${n - 1}), uma por keyword. Para cada uma: animation, accentColor opcional, e glossaryLine OPCIONAL (uma frase curta: mini-definição ou contexto tipo glossário relâmpago sob o termo, quando fizer sentido pedagógico).

(2) complementaryOverlays — 3 a 8 overlays executáveis no player (lower-thirds, stickers, callouts, banners). Devem complementar as bolhas, não repetir o mesmo texto de forma redundante.

(3) creativeInserts — 5 a 12 ideias de INSERTS criativos (roteiro para produção). Cada ideia deve soar como conselho de diretor: o que mostrar, porquê, e como o Remotion ou pós-produção pode executar. Varia entre:
   - texto/legendas na tela (glossários, sequências de texto, piadas visuais)
   - sugestões de ecrã / terminal / UI (descreve o que gravar ou simular — o player atual só tem texto/overlays)
   - motion graphics / metáforas visuais (descreve animação simples que se pode aproximar com overlays)
   - comparações before/after (split mental → sugere texto lado a lado ou sequência)
   - ancoragem emocional (citações curtas, depoimentos em texto)
   Usa category ∈ [${insertCats}]. Cada item OBRIGATÓRIO: category, title (curto), description (1-3 frases concretas), remotionHint (como mapear: kind sugerido entre [${overlayKinds}], timing, texto sugerido, camadas). Opcionais: anchorMs (0..${Math.round(videoDurationMs)}), anchorPhrase (trecho da fala), suggestedDurationMs.

(4) dynamicInserts — 4 a 10 inserts ANIMADOS no vídeo. Campos base: atMs, durationMs (650–5200), layout ∈ [${dynLayouts}], entrance ∈ [${dynEntrances}], title, subtitle opcional, accentColor opcional.
   OBRIGATÓRIO: pelo menos 4 entradas com layout que começa por "frame-" (cenas de ecrã inteiro como capas pedagógicas). Usa também card-mid/strip-lower só se precisares de reforços curtos.
   Layouts simples: card-mid, strip-lower, corner-chip, focus-fill, split-hint.
   FRAMES PADRÃO (estilo “capa” / explicativo — preferir quando couber no conteúdo):
   - frame-paper-sketch: fundo papel + traço manuscrito. Usa comparison { leftValue, leftLabel, rightValue, rightLabel } para comparação lado a lado; ou só title/subtitle. footerLine opcional (conclusão em destaque).
   - frame-neon-brand: fundo escuro + néon roxo/rosa. kicker (pequeno, caps), title (marca/tema), subtitle (ex.: data “7 FEV — AO VIVO”), iconEmoji opcional no quadrado ao lado.
   - frame-tech-grid: grelha + brilho laranja de baixo. title = faixa superior (caps gradiente); bodyLines = array 1–6 linhas (texto branco/laranja alternado, última pode ser destaque); footerLine = faixa inferior caps.
   - frame-stack-hook: ícone circular no topo (iconEmoji), title, subtitle, bodyLines (decomposição tipo custo / passos).
   - frame-comparison-row: comparação vs (usa comparison; se faltar, title vs subtitle).
   - frame-timeline-mini: timelineItems array 2–4 de { caption, label } (ano ou fase + descrição).
   Campos opcionais globais: bodyLines[], comparison{}, timelineItems[], footerLine, kicker, iconEmoji.
   Varia layouts; alinha atMs à transcrição. Evita texto idêntico a complementaryOverlays no mesmo instante.

(5) mood + captionStyle, videoMotion, vignette, progressBar — coerentes com o tom do vídeo.

Duração total: ~${durSec}s.

Devolve APENAS JSON válido (sem markdown, sem texto extra):
{
  "mood": "…",
  "captionStyle": "default" | "bold" | "minimal",
  "videoMotion": "none" | "subtle" | "medium",
  "vignette": "light" | "medium" | "heavy",
  "progressBar": "default" | "thick" | "hidden",
  "keywordEffects": [
    { "animation": "spring-pop", "accentColor": "#FF5500", "glossaryLine": "opcional, curto" }
  ],
  "complementaryOverlays": [ { "atMs": 1200, "durationMs": 2400, "kind": "lower-third", "text": "…", "subtext": "…", "accentColor": "#FF3366" } ],
  "creativeInserts": [
    {
      "category": "motion-metaphor",
      "anchorMs": 5000,
      "anchorPhrase": "trecho opcional",
      "title": "Título da ideia",
      "description": "O que mostrar e o efeito pedagógico.",
      "remotionHint": "Ex.: title-banner aos 4.8s com… ou sticker-tr com…",
      "suggestedDurationMs": 2500
    }
  ],
  "dynamicInserts": [
    {
      "atMs": 3200,
      "durationMs": 2800,
      "layout": "frame-stack-hook",
      "entrance": "spring-pop",
      "title": "CONCEITO",
      "subtitle": "(valor ou dado principal)",
      "iconEmoji": "🛞",
      "bodyLines": ["Contexto curto", "Pergunta ao espectador", "Cálculo ou passo", "RESULTADO"],
      "accentColor": "#f97316"
    },
    {
      "atMs": 9000,
      "durationMs": 3200,
      "layout": "frame-paper-sketch",
      "entrance": "fade-zoom",
      "comparison": {
        "leftValue": "R$ 50",
        "leftLabel": "POR SEMANA",
        "rightValue": "R$ 200",
        "rightLabel": "POR MÊS"
      },
      "footerLine": "Conclusão em uma linha",
      "accentColor": "#c45c1a"
    }
  ]
}

Regras keywordEffects:
- EXATAMENTE ${n} elementos na mesma ordem que as keywords listadas abaixo.
- animation ∈ [${animList}]
- glossaryLine: máx. ~120 caracteres; só quando ajudar a explicar o termo.

Regras complementaryOverlays:
- kind ∈ [${overlayKinds}]
- durationMs entre 800 e 4000; espalha atMs; margem ≥ 400ms face a keywords quando possível.

Regras dynamicInserts:
- layout ∈ [${dynLayouts}]; entrance ∈ [${dynEntrances}]
- atMs entre 0 e ${Math.round(videoDurationMs)}; não sobrepor vários focus-fill no mesmo segundo se possível

Keywords (texto e frame — alinha keywordEffects[0] com keyword 0, etc.):
${keywordLines || "  (nenhuma)"}

Transcrição:
"${transcript.slice(0, 2200).replace(/"/g, "'")}"
${notesBlock}
JSON:`;

  try {
    const res = await fetch(`${origin}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "llama3.2",
        prompt,
        stream: false,
      }),
      signal: AbortSignal.timeout(90_000),
    });

    if (!res.ok) {
      console.warn("[VisualPlan] Ollama HTTP", res.status);
      return fallback();
    }

    const data = (await res.json()) as { response?: string };
    const rawText = typeof data.response === "string" ? data.response : "";
    const parsed = extractJsonObject(rawText);
    if (!parsed) {
      console.warn("[VisualPlan] Could not parse JSON from model.");
      return fallback();
    }

    const plan = validateAndNormalizeVisualPlan(parsed, n, videoDurationMs);
    const filled = finalize(plan);
    console.log(
      "[VisualPlan] Applied plan:",
      plan.mood ?? "(no mood)",
      "| overlays:",
      filled.complementaryOverlays.length,
      "dynamic:",
      filled.dynamicInserts.length
    );
    return filled;
  } catch (e) {
    console.warn("[VisualPlan] Ollama error, defaults:", e);
    return fallback();
  }
}
