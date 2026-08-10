import type { NextConfig } from "next";

const AUTH_SERVICE = process.env.AUTH_SERVICE_URL || "http://localhost:4001";
const ADMIN_SERVICE = process.env.ADMIN_SERVICE_URL || "http://localhost:4002";
const CORE_SERVICE = process.env.CORE_SERVICE_URL || "http://localhost:4003";

const nextConfig: NextConfig = {
  reactStrictMode: true,

  // Single place that wires the frontend to all 3 backend services —
  // equivalent to the Vite `server.proxy` config. The browser only ever
  // talks to /api/auth/*, /api/admin/*, /api/core/*; Next.js transparently
  // forwards each to the right service. No separate API route layer.
  async rewrites() {
    return [
      { source: "/api/auth/:path*", destination: `${AUTH_SERVICE}/:path*` },
      { source: "/api/admin/:path*", destination: `${ADMIN_SERVICE}/:path*` },
      { source: "/api/core/:path*", destination: `${CORE_SERVICE}/:path*` },
    ];
  },

  async headers() {
    return [
      {
        // Helmet covers the 3 Express services; these headers cover the
        // pages Next.js serves directly.
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },

  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
};

export default nextConfig;
