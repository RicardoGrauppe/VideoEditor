import { NextRequest, NextResponse } from "next/server";
import { runHealthChecks, resolveFfmpegPath } from "@/lib/health-checks";

export const dynamic = "force-dynamic";

export async function GET() {
  const ffmpegPath = resolveFfmpegPath();
  const services = await runHealthChecks({}, ffmpegPath);
  return NextResponse.json({
    services,
    checkedAt: new Date().toISOString(),
  });
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    ollamaBaseUrl?: string;
  };

  const ffmpegPath = resolveFfmpegPath();
  const services = await runHealthChecks(
    { ollamaBaseUrl: body.ollamaBaseUrl },
    ffmpegPath
  );

  return NextResponse.json({
    services,
    checkedAt: new Date().toISOString(),
  });
}
