import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/", destination: "/pos", permanent: false },
      { source: "/demo", destination: "/pos", permanent: false },
    ];
  },
  devIndicators: false,
  experimental: { turbopackFileSystemCacheForDev: false },
};

export default nextConfig;
