/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  images: { unoptimized: true },
  async rewrites() {
    const api = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3011";
    return [
      { source: "/api/:path*", destination: `${api}/:path*` },
      { source: "/thumbs/:path*", destination: `${api}/thumbs/:path*` },
    ];
  },
};
export default config;
