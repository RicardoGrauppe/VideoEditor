import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow large video uploads (500MB)
  serverExternalPackages: [
    "@huggingface/transformers",
    "@remotion/bundler",
    "@remotion/renderer",
    "fluent-ffmpeg",
    "ffmpeg-static",
  ],
  experimental: {
    serverActions: {
      bodySizeLimit: "500mb",
    },
  },
};

export default nextConfig;
