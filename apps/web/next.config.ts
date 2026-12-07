import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  transpilePackages: ["@workspace/ui", "@workspace/shared"],
  turbopack: {
    resolveAlias: {
      "@workspace/shared": "../../packages/shared/dist/index.js",
    },
  },
}

export default nextConfig


