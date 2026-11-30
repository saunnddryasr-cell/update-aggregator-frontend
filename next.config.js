const { PHASE_DEVELOPMENT_SERVER } = require("next/constants");

/** @type {import('next').NextConfig} */
module.exports = (phase) => {
  const isDev = phase === PHASE_DEVELOPMENT_SERVER;
  const backendUrl = process.env.BACKEND_API_URL?.trim();
  const hasValidBackendUrl =
    backendUrl && (backendUrl.startsWith("http://") || backendUrl.startsWith("https://"));

  return {
    reactStrictMode: true,
    output: "standalone",
    distDir: isDev ? ".next-dev" : ".next",
    onDemandEntries: {
      maxInactiveAge: 60 * 60 * 1000,
      pagesBufferLength: 20,
    },
    async rewrites() {
      if (!hasValidBackendUrl) return [];
      const normalized = backendUrl.replace(/\/+$/, "");
      return [
        {
          source: "/api/:path*",
          destination: `${normalized}/api/:path*`,
        },
      ];
    },
  };
};
