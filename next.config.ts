import type { NextConfig } from "next";

const config: NextConfig = {
  devIndicators: false,
  env: {
    // Each deploy gets its own service worker cache.
    NEXT_PUBLIC_BUILD: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 10) ?? String(Date.now()),
  },
};

export default config;
