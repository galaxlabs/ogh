import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // NB: experimental.inlineCss was tried (deploy 795ea5b8) and reverted: it
  // removed the 2 blocking stylesheet links but inlined the full CSS twice
  // (<style> + RSC flight) — HTML 160KB→568KB and local LCP regressed.
  // Edge-cached HTML (gateway d7f1f780) already shrinks the CSS round-trip.
  images: {
    // Custom loader: unsplash sources get width/format params appended;
    // Frappe-hosted files pass through (v15 has no on-the-fly resize).
    // No /_next/image endpoint is ever generated, so the edge optimizer's
    // content-type problem with the Frappe host never applies.
    loader: "custom",
    loaderFile: "./image-loader.ts",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "pf.digigalaxy.cloud",
      },
      {
        protocol: "https",
        hostname: "digigalaxy.cloud",
      },
      {
        protocol: "https",
        hostname: "opengraph.githubassets.com",
      },
    ],
  },
};

export default nextConfig;
