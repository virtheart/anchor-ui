import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: "/virtheart",
  allowedDevOrigins: ["todo.virtheart.com"],
  experimental: {
    agentFeedback: true,
    // Admin routes mount after a client auth check, so instant validation is opt-in per route.
    instantInsights: {
      validationLevel: "manual-warning",
    },
  },
  cacheComponents: true,
  partialPrefetching: true,
  devIndicators: false,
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
