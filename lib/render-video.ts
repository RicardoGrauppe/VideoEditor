import path from "path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import type { VideoEditProps } from "../remotion/VideoEdit";

let bundleCache: string | null = null;

async function getBundleUrl(): Promise<string> {
  if (bundleCache) return bundleCache;

  console.log("[Remotion] Bundling composition...");
  bundleCache = await bundle({
    entryPoint: path.join(process.cwd(), "remotion/index.ts"),
    webpackOverride: (config) => config,
  });
  console.log("[Remotion] Bundle ready.");
  return bundleCache;
}

export async function renderVideo(
  props: VideoEditProps,
  outputPath: string,
  onProgress?: (p: number) => void
): Promise<void> {
  const serveUrl = await getBundleUrl();

  const composition = await selectComposition({
    serveUrl,
    id: "VideoEdit",
    inputProps: props,
  });

  console.log(`[Remotion] Rendering ${composition.durationInFrames} frames...`);

  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    outputLocation: outputPath,
    inputProps: props,
    crf: 18,
    onProgress: ({ progress }) => {
      if (onProgress) onProgress(Math.round(progress * 100));
    },
  });

  console.log("[Remotion] Render complete →", outputPath);
}
