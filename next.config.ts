import type { NextConfig } from "next";

// Listing photos live in Supabase Storage; next/image may optimise them.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  // Don't advertise the stack: drops the "X-Powered-By: Next.js" response header.
  poweredByHeader: false,
  images: {
    remotePatterns: [
      ...(supabaseUrl ? [new URL(`${supabaseUrl}/storage/v1/object/public/**`)] : []),
      // Free Unsplash photos for the sample homes and the homepage.
      new URL("https://images.unsplash.com/**"),
    ],
  },
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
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
