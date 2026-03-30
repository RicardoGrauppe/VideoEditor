/**
 * Local Whisper transcription via @huggingface/transformers.
 * Downloads the model on first run (~150MB for whisper-small),
 * then runs fully offline.
 *
 * Node.js has no AudioContext — we decode WAV to Float32Array (see HF docs:
 * https://huggingface.co/docs/transformers.js/guides/node-audio-processing)
 */

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { pipeline, env } = require("@huggingface/transformers") as typeof import("@huggingface/transformers");
import path from "path";
import fs from "fs";
import { WaveFile } from "wavefile";

// Cache models inside the project to avoid re-downloading
env.cacheDir = path.join(process.cwd(), ".hf-cache");

export type WordTimestamp = {
  text: string;
  startMs: number;
  endMs: number;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let transcriber: any = null;

async function getTranscriber() {
  if (!transcriber) {
    console.log("[Whisper] Loading model (first time may take a while)...");
    transcriber = await pipeline(
      "automatic-speech-recognition",
      "onnx-community/whisper-small",
      {
        dtype: {
          encoder_model: "fp32",
          decoder_model_merged: "q4",
        },
        device: "cpu",
      }
    );
    console.log("[Whisper] Model ready.");
  }
  return transcriber;
}

/**
 * Load 16 kHz mono float samples for Whisper (expects ~16kHz).
 * extract-audio already outputs 16kHz mono WAV; resample/bit depth still applied for safety.
 */
function loadWavAsFloat32Mono(audioPath: string): Float32Array {
  const buffer = fs.readFileSync(audioPath);
  const wav = new WaveFile(new Uint8Array(buffer));
  wav.toBitDepth("32f");
  wav.toSampleRate(16000);

  const raw = wav.getSamples(false) as
    | Float32Array
    | Float64Array
    | Array<Float32Array | Float64Array>;

  let mono: Float32Array | Float64Array;

  if (Array.isArray(raw)) {
    if (raw.length > 1) {
      const SCALING_FACTOR = Math.sqrt(2);
      const ch0 = raw[0];
      const ch1 = raw[1];
      const len = Math.min(ch0.length, ch1.length);
      const merged = new Float64Array(len);
      for (let i = 0; i < len; i++) {
        merged[i] = (SCALING_FACTOR * (ch0[i] + ch1[i])) / 2;
      }
      mono = merged;
    } else {
      mono = raw[0];
    }
  } else {
    mono = raw;
  }

  return mono instanceof Float32Array ? mono : Float32Array.from(mono);
}

/**
 * onnx-community/whisper-small is not exported with cross-attentions, so
 * `return_timestamps: "word"` fails. We use segment timestamps and spread
 * words proportionally by character length inside each segment.
 */
function segmentTextToWordTimestamps(
  segmentText: string,
  startSec: number,
  endSec: number
): WordTimestamp[] {
  const words = segmentText.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const startMs = startSec * 1000;
  const endMs = endSec * 1000;
  const durationMs = Math.max(80, endMs - startMs);
  const totalChars = words.reduce((s, w) => s + Math.max(1, w.length), 0);

  const out: WordTimestamp[] = [];
  let t = startMs;
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const frac = Math.max(1, w.length) / totalChars;
    const isLast = i === words.length - 1;
    const nextEnd = isLast ? endMs : t + durationMs * frac;
    out.push({
      text: w,
      startMs: Math.round(t),
      endMs: Math.round(nextEnd),
    });
    t = nextEnd;
  }
  return out;
}

type WhisperChunk = { text?: string; timestamp?: [number, number] };

export async function transcribeVideo(audioPath: string): Promise<WordTimestamp[]> {
  const t = await getTranscriber();
  const audioData = loadWavAsFloat32Mono(audioPath);

  console.log("[Whisper] Transcribing (segment timestamps → word estimates)...");
  const result = await (t as (audio: Float32Array, opts: object) => Promise<unknown>)(audioData, {
    return_timestamps: true,
    language: "portuguese",
    task: "transcribe",
    chunk_length_s: 30,
    stride_length_s: 5,
  });

  const chunks: WordTimestamp[] = [];
  const segments = (result as { chunks?: WhisperChunk[] }).chunks;

  if (Array.isArray(segments) && segments.length > 0) {
    for (const chunk of segments) {
      const text = (chunk.text ?? "").trim();
      if (!text) continue;
      const ts = chunk.timestamp;
      const start = ts?.[0] ?? 0;
      const end = ts?.[1] ?? start + 0.5;
      chunks.push(...segmentTextToWordTimestamps(text, start, end));
    }
  } else {
    const full = typeof (result as { text?: string }).text === "string"
      ? (result as { text: string }).text.trim()
      : "";
    if (full) {
      const audioSec = audioData.length / 16000;
      chunks.push(...segmentTextToWordTimestamps(full, 0, Math.max(1, audioSec)));
    }
  }

  console.log(`[Whisper] Got ${chunks.length} word chunks.`);
  return chunks;
}
