import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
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
