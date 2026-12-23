import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The bridge runs entirely server-side; nothing is exposed to the client bundle.
  output: "standalone",
};

export default nextConfig;
