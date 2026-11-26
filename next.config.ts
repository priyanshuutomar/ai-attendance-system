import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Enable React strict mode for best practices */
  reactStrictMode: true,

  /* Allow images from any hostname (for student photos) */
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**" },
    ],
  },

  /* Explicitly use Webpack for production builds (avoids Turbopack junction issue on Windows) */
  experimental: {},
};

export default nextConfig;
