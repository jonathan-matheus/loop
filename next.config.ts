import type { NextConfig } from "next";

// Security headers for every response in production. The CSP allows only this
// site; 'unsafe-inline' is needed for the inline scripts Next.js adds to
// prerendered pages (a nonce would force every page to render per request).
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: CSP },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

// A Node.js server (API + pages) packed with only the files it needs.
const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // dev server opened as http://127.0.0.1 (next dev only allows "localhost" by default)
  allowedDevOrigins: ["127.0.0.1"],
  images: { unoptimized: true },
  // sharp (image optimization, ~46 MB) is never used: images are unoptimized.
  outputFileTracingExcludes: { "*": ["node_modules/@img/**", "node_modules/sharp/**"] },
  async headers() {
    if (process.env.NODE_ENV !== "production") return [];
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
