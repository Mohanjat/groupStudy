import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["mongoose"],
  experimental: {
    agentUpgrade: "security",
  },
  turbopack: { root: process.cwd() },
};

export default nextConfig;
