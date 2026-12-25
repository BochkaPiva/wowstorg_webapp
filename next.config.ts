import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the optional S3 adapter in ExcelJS's unzipper lazy on the server.
  serverExternalPackages: ["exceljs"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Deliberately not a full script-src policy: Next/GSAP need a separate CSP rollout.
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'",
          },
        ],
      },
      { source: "/api/auth/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
    ];
  },
  outputFileTracingIncludes: {
    "/api/dino/park": [
      "./docs/dino/park/tour.html",
      "./docs/dino/park/trials.mjs",
      "./docs/dino/park/duels.mjs",
      "./docs/dino/park/pass.js",
      "./docs/dino/park/pass.css",
      "./docs/dino/park/park-ui.css",
      "./docs/dino/park/games.css",
      "./src/app/dino.css",
    ],
    "/api/proposals/*/exports/*": ["./src/server/projects/proposal-template-v1/**/*"],
  },
};

export default nextConfig;
