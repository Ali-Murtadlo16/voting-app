import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite (Postgres embedded untuk lokal) & pg tidak perlu dibundel.
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  poweredByHeader: false,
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
