/**
 * Extract audio from a video file using ffmpeg-static.
 * Returns a .wav path suitable for Whisper.
 */
import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "ffmpeg-static";
import path from "path";
import os from "os";

// Point fluent-ffmpeg at the bundled binary
if (ffmpegPath) {
  ffmpeg.setFfmpegPath(ffmpegPath);
}

export async function extractAudio(videoPath: string): Promise<string> {
  const outPath = path.join(os.tmpdir(), `audio-${Date.now()}.wav`);

  return new Promise((resolve, reject) => {
    ffmpeg(videoPath)
      .noVideo()
      .audioChannels(1)
      .audioFrequency(16000)
      .format("wav")
      .on("end", () => resolve(outPath))
      .on("error", reject)
      .save(outPath);
  });
}
