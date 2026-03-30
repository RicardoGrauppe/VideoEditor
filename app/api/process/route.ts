import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { extractAudio } from "@/lib/extract-audio";
import { transcribeVideo } from "@/lib/transcribe";
import { extractKeywords } from "@/lib/extract-keywords";
import { generateVisualPlan } from "@/lib/generate-visual-plan";
import { renderVideo } from "@/lib/render-video";

export const maxDuration = 300; // 5 min timeout for Vercel (irrelevant locally)

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const file = form.get("video") as File | null;

  if (!file) {
    return NextResponse.json({ error: "No video file provided" }, { status: 400 });
  }

  // 1. Save uploaded video
  const uploadsDir = path.join(process.cwd(), "public/uploads");
  fs.mkdirSync(uploadsDir, { recursive: true });

  const videoFilename = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const videoPath = path.join(uploadsDir, videoFilename);
  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(videoPath, buffer);

  console.log(`[Pipeline] Video saved: ${videoPath}`);

  try {
    // 2. Extract audio for Whisper
    console.log("[Pipeline] Extracting audio...");
    const audioPath = await extractAudio(videoPath);

    // 3. Transcribe with local Whisper
    console.log("[Pipeline] Transcribing...");
    const words = await transcribeVideo(audioPath);

    // Cleanup audio
    fs.unlinkSync(audioPath);

    // 4. Extract keywords (Ollama only; vazio se falhar)
    const ollamaRaw = form.get("ollamaBaseUrl");
    const ollamaBaseUrl =
      typeof ollamaRaw === "string" && ollamaRaw.trim() ? ollamaRaw.trim() : undefined;
    const keywords = await extractKeywords(words, 30, { ollamaBaseUrl });

    const durationMs =
      words.length > 0 ? words[words.length - 1].endMs + 500 : 30000;

    const transcript = words.map((w) => w.text).join(" ");
    const directorRaw = form.get("directorNotes");
    const directorNotes =
      typeof directorRaw === "string" ? directorRaw.slice(0, 2000) : "";
    console.log(
      "[Pipeline] Generating visual plan after keywords (Ollama or defaults)..."
    );
    const visualPlan = await generateVisualPlan(transcript, keywords, {
      ollamaBaseUrl,
      directorNotes,
      durationMs,
      words: words.map((w) => ({ startMs: w.startMs, text: w.text })),
      fps: 30,
    });

    // 6. Render with Remotion
    const outputFilename = `output-${Date.now()}.mp4`;
    const outputPath = path.join(process.cwd(), "public/outputs", outputFilename);
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });

    await renderVideo(
      { videoFile: videoFilename, words, keywords, durationMs, visualPlan },
      outputPath
    );

    return NextResponse.json({
      success: true,
      outputUrl: `/outputs/${outputFilename}`,
      wordCount: words.length,
      keywordCount: keywords.length,
      durationMs,
      videoFile: videoFilename,
      words,
      keywords,
      visualPlan,
    });
  } catch (err) {
    console.error("[Pipeline] Error:", err);
    // Cleanup video on error
    fs.unlinkSync(videoPath);
    return NextResponse.json(
      { error: String(err) },
      { status: 500 }
    );
  }
}
