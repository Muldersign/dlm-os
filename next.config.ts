import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Interne applicatie: alle pagina's zijn persoonlijk en dynamisch.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  poweredByHeader: false,
};

export default nextConfig;
