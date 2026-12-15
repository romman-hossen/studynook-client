/** @type {import('next').NextConfig} */

// Address of the Express server (studynook-server)
const API_URL = process.env.API_URL || "http://localhost:5000";

const nextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      // Rooms and profile photos can use an image URL from any website
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  // Send every /api request to the Express server.
  // The browser only talks to this site, so the HTTP-only cookie
  // works with sameSite "strict" in production too.
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${API_URL}/api/:path*`,
      },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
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
