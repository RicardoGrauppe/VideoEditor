import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { parseRenderRequestBody } from "@/lib/parse-render-body";
import { renderVideo } from "@/lib/render-video";

export const maxDuration = 300;

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = parseRenderRequestBody(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const videoPath = path.join(process.cwd(), "public/uploads", parsed.props.videoFile);
  if (!fs.existsSync(videoPath)) {
    return NextResponse.json(
      { error: "Ficheiro de vídeo já não está no servidor (processa de novo o upload)." },
      { status: 404 }
    );
  }

  const outputFilename = `output-${Date.now()}.mp4`;
  const outputPath = path.join(process.cwd(), "public/outputs", outputFilename);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });

  try {
    await renderVideo(parsed.props, outputPath);
  } catch (err) {
    console.error("[Render] Error:", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }

  return NextResponse.json({
    success: true,
    outputUrl: `/outputs/${outputFilename}`,
  });
}
