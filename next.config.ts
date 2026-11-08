import type { NextConfig } from "next";

// Static export: the app is plain HTML/CSS/JS, the data lives in the
// browser's localStorage, so no Node.js server is needed in production.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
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
