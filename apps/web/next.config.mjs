/** @type {import('next').NextConfig} */
const apiProxyTarget = process.env.API_PROXY_TARGET?.replace(/\/+$/, '');

const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return apiProxyTarget
      ? [
          {
            source: '/_backend/v1/:path*',
            destination: `${apiProxyTarget}/:path*`,
          },
        ]
      : [];
  },
};

export default nextConfig;
