/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  images: { unoptimized: true },
  async rewrites() {
    const api = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3011";
    // Thumbnails are served from the API's THUMB_DIR. In local dev that dir is
    // empty (the images live on prod), so set THUMBS_URL to the prod origin
    // (e.g. https://kiosk.datenkrake.gastspiel.rath.li) to proxy them. Unset in
    // prod → falls back to the API, behaviour unchanged.
    const thumbs =
      process.env.THUMBS_URL ??
      (process.env.NODE_ENV === "production"
        ? api
        : "https://kiosk.datenkrake.gastspiel.rath.li");
    return [
      { source: "/api/:path*", destination: `${api}/:path*` },
      { source: "/thumbs/:path*", destination: `${thumbs}/thumbs/:path*` },
    ];
  },
};
export default config;
