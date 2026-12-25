/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  reactStrictMode: true,
  poweredByHeader: false,
  async rewrites() {
    // When running behind Caddy or local proxy, API_INTERNAL_URL can proxy /api/* cleanly.
    const internalApi = process.env.API_INTERNAL_URL;
    if (!internalApi) return [];
    return [
      {
        source: "/api/:path*",
        destination: `${internalApi.replace(/\/$/, "")}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
