import type { NextConfig } from "next";

const invoked = `${process.argv.join(" ")} ${process.env.npm_lifecycle_event ?? ""}`;
const cloudflareBuild = /(?:^|\s)(?:vite|vinext|build:cf|build:vinext)(?:\s|$)/.test(invoked);

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite"],
  poweredByHeader: false,
  devIndicators: false,
  async redirects() {
    return [
      { source: "/notes", destination: "/blog", statusCode: 301 },
      { source: "/notes/:slug", destination: "/blog/:slug", statusCode: 301 },
    ];
  },
  ...(cloudflareBuild
    ? {}
    : {
        turbopack: {
          resolveAlias: {
            "cloudflare:workers": "./src/shims/cloudflare-workers.ts",
          },
        },
      }),
};

export default nextConfig;
