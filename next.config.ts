import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hide the floating Next.js dev badge (the "N" button and its Turbopack label). Local development only; customers never see it.
  devIndicators: false,
  // Receipt uploads go through server actions. Match the 4 MB receipt limit in src/lib/uploads.ts.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
};

export default nextConfig;
