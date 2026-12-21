import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "@distube/ytdl-core",
    "meriyah",
    "jsdom",
    "bgutils-js",
    "msedge-tts",
  ],
  outputFileTracingIncludes: {
    "/api/extract-audio": [
      "./node_modules/@distube/ytdl-core/**/*",
      "./node_modules/meriyah/**/*",
    ],
  },
  async redirects() {
    return [
      {
        source: "/tools/file-converter",
        destination: "/",
        statusCode: 301,
      },
      {
        source: "/",
        has: [{ type: "query", key: "tab", value: "youtube" }],
        destination: "/tools/youtube-ai-studio",
        statusCode: 301,
      },
      {
        source: "/tools/youtube-audit",
        destination: "/tools/youtube-seo-audit",
        statusCode: 301,
      },
      {
        source: "/tools/audio-transcriber",
        destination: "/tools/ai-transcriber",
        statusCode: 301,
      },
      {
        source: "/tools/ai-video-clipper",
        destination: "/tools/ai-video-editor",
        statusCode: 301,
      },
      {
        source: "/blog/how-to-compress-video-files-without-losing-quality-free-guide",
        destination: "/blog/how-to-compress-video-files-for-free-without-losing-quality",
        statusCode: 301,
      },
      {
        source: "/tools/video-to-gif",
        destination: "/convert/video-to-gif",
        statusCode: 301,
      },
      {
        source: "/blog/how-to-convert-heic-to-jpg-for-free-iphone-to-windows-mac",
        destination: "/blog/why-is-my-iphone-photo-heic-and-how-to-convert-to-jpg-free",
        statusCode: 301,
      },
      {
        source: "/blog/how-to-compress-video-for-whatsapp-status-under-30-seconds",
        destination: "/blog/how-to-compress-video-files-for-whatsapp-and-discord-without-losing-quality",
        statusCode: 301,
      },
      {
        source: "/blog/how-to-spy-on-your-competitors-youtube-tags-for-free",
        destination: "/blog/how-to-see-the-tags-on-a-youtube-video-and-how-to-use-them",
        statusCode: 301,
      },
      {
        source: "/og-image.png",
        destination: "/og-image-v2.jpg",
        statusCode: 301,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
        ],
      },
      {
        source: "/models/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/ffmpeg/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/ffmpeg/ffmpeg-core.wasm",
        headers: [
          {
            key: "Content-Type",
            value: "application/wasm",
          },
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/og-image-v2.:ext",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/pdf.worker-3.11.174.min.js",
        headers: [
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
  webpack: (config) => {
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      path: false,
      crypto: false,
      canvas: false,
    };
    config.resolve.alias = {
      ...config.resolve.alias,
      canvas: false,
      sharp$: false,
      "onnxruntime-node$": false,
    };
    return config;
  },
};

export default nextConfig;
