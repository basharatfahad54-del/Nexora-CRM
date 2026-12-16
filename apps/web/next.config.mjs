/** @type {import('next').NextConfig} */
const apiProxyTarget = process.env.API_PROXY_TARGET?.replace(/\/+$/, '');
const configuredApiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
const isLocalApiBase = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(configuredApiBase || '');
const apiBase =
  configuredApiBase && !(process.env.NODE_ENV === 'production' && isLocalApiBase)
    ? configuredApiBase
    : apiProxyTarget
      ? '/_backend/v1'
      : undefined;

const nextConfig = {
  reactStrictMode: true,
  env: apiBase ? { NEXT_PUBLIC_API_BASE_URL: apiBase } : {},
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
