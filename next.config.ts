import type { NextConfig } from "next";

// Listing photos live in Supabase Storage; next/image may optimise them.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  // Don't advertise the stack: drops the "X-Powered-By: Next.js" response header.
  poweredByHeader: false,
  images: {
    remotePatterns: [
      ...(supabaseUrl ? [new URL(`${supabaseUrl}/storage/v1/object/public/**`)] : []),
      // Free Unsplash photos for the sample homes and the homepage. Their links carry
      // size and quality settings after "?", so query strings must be allowed here
      // (a new URL(...) pattern blocks them).
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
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
