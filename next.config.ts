import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Cache Components (Next 16's PPR-everywhere mode) requires every
  // dynamic data access (cookies(), auth-scoped queries) to be wrapped in
  // Suspense or explicitly cached -- a large restructuring with no payoff
  // for this app yet. Staying on standard dynamic/static rendering.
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
