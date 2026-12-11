import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function createNextConfig(phase: string): NextConfig {
  const defaultDistDir =
    phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next";

  return {
    distDir: process.env.NEXT_DIST_DIR || defaultDistDir,
    poweredByHeader: false,
    async rewrites() {
      // The API is a separate Express service (see backend/). When BACKEND_URL is
      // set, every /api/* call is proxied server-side so the browser keeps talking
      // to one origin: no CORS, and no client-side API base URL to configure.
      // The value is resolved at build time, so it must be present when building.
      const backendUrl = process.env.BACKEND_URL?.trim().replace(/\/+$/, "");
      if (!backendUrl) return [];

      return {
        beforeFiles: [
          { source: "/api/:path*", destination: `${backendUrl}/api/:path*` },
        ],
        afterFiles: [],
        fallback: [],
      };
    },
    async headers() {
      return [
        {
          source: "/(.*)",
          headers: [
            { key: "X-Content-Type-Options", value: "nosniff" },
            { key: "X-Frame-Options", value: "SAMEORIGIN" },
            { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
            {
              key: "Permissions-Policy",
              // The AI Live Tutor needs the microphone for 
              // speech input; camera and geolocation stay disabled.
              value: "camera=(), microphone=(self), geolocation=()",
            },
          ],
        },
        {
          // Large anatomical assets: cache briefly so repeat views do not refetch.
          source: "/models/:path*",
          headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
        },
      ];
    },
    experimental: {
      optimizePackageImports: [
        "lucide-react",
        "@radix-ui/react-accordion",
        "@radix-ui/react-tabs",
      ],
      cpus: 1,
      webpackBuildWorker: false,
      staticGenerationMaxConcurrency: 1,
    },
    images: {
      remotePatterns: [
        { protocol: "https", hostname: "img.youtube.com" },
        { protocol: "https", hostname: "i.ytimg.com" },
      ],
    },
  };
}
