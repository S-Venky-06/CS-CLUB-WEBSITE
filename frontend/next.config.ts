import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // Sends the styles inside each page. On a slow phone connection that saves a whole trip to the server before any text shows.
  experimental: { inlineCss: true },
  allowedDevOrigins: ['long-windows-enter.loca.lt', '*.loca.lt'],
  async redirects() {
    return [{ source: "/dashboard/notifications", destination: "/dashboard/announcements", permanent: true }];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
  },
};

export default nextConfig;
