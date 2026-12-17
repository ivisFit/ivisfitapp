import type { NextConfig } from "next";
import path from "node:path";
import withBundleAnalyzer from "@next/bundle-analyzer";
import withPWA from "@ducanh2912/next-pwa";
import { shouldPrecacheManifestUrl } from "./lib/pwa-precache-filter";
import { pwaRuntimeCaching } from "./lib/pwa-runtime-cache";
import { PERMISSIONS_POLICY } from "./src/lib/permissions-policy";

const cspHeader = `
  default-src 'self';
  script-src 'self' 'unsafe-eval' 'unsafe-inline' https://vercel.live https://browser.sentry.io;
  worker-src 'self';
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
  img-src 'self' blob: data: https:;
  font-src 'self' https://fonts.gstatic.com;
  connect-src 'self' https://*.supabase.co https://*.vercel-insights.com wss://*.vercel-insights.com https://browser.sentry.io;
  media-src 'self' blob: data: https:;
  frame-src 'self' https://vercel.live https://www.youtube.com https://www.youtube-nocookie.com;
  object-src 'none';
  base-uri 'self';
  form-action 'self';
  frame-ancestors 'self';
  upgrade-insecure-requests;
`.replace(/\s+/g, " ").trim();

const bundleAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

const pwaConfig = {
  dest: "public",
  register: true,
  reloadOnOnline: false,
  // Avoid next-pwa injecting async cacheWillUpdate (missing helpers in sw.js).
  cacheStartUrl: true,
  dynamicStartUrl: false,
  disable: process.env.NODE_ENV === "development",
  buildExcludes: [/middleware-manifest\.json$/],
  publicExcludes: [
    "!noprecache/**/*",
    "!videos/**/*",
    "!imgs/**/*",
    "!auth/fondovideo.mp4",
  ],
  fallbacks: {
    document: "/offline",
  },
  workboxOptions: {
    // Activate immediately so a broken SW cannot stay in waiting forever.
    skipWaiting: true,
    clientsClaim: true,
    navigationPreload: false,
    // Keep native async/await in the generated SW; older targets emit
    // `_async_to_generator` without bundling the helper.
    babelPresetEnvTargets: [
      "chrome >= 67",
      "edge >= 79",
      "firefox >= 65",
      "safari >= 11.1",
    ],
    maximumFileSizeToCacheInBytes: 2 * 1024 * 1024,
    // Keep source maps and webpack manifests out of precache, but include
    // the small local woff2 files. next-pwa drops those fonts by default.
    exclude: [/\.map$/, /^manifest.*\.js$/],
    manifestTransforms: [
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (manifestEntries: any) => {
        const manifest = manifestEntries.filter(({ url }: { url: string }) =>
          shouldPrecacheManifestUrl(url),
        );
        return { manifest, warnings: [] };
      },
    ],
    // Workbox types require Promise-returning plugins; ours return Promises
    // without `async` so next-pwa does not emit missing helper calls in sw.js.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    runtimeCaching: pwaRuntimeCaching as any,
  },
};

const nextConfig: NextConfig = {
  transpilePackages: ["@ivisfit/database", "@ivisfit/auth"],
  compiler: {
    styledComponents: true,
  },
  experimental: {
    viewTransition: true,
    optimizePackageImports: ["lucide-react", "@mui/material", "@mui/icons-material"],
  },
  outputFileTracingRoot: path.join(__dirname, "../.."),
  poweredByHeader: false,
  async headers() {
    const devCacheHeaders =
      process.env.NODE_ENV === "development"
        ? [
            {
              key: "Cache-Control",
              value: "no-store, no-cache, must-revalidate, max-age=0",
            },
            { key: "Pragma", value: "no-cache" },
            { key: "Expires", value: "0" },
          ]
        : [];

    const prodStaticCache =
      process.env.NODE_ENV === "production"
        ? [
            {
              source: "/_next/static/:path*",
              headers: [
                {
                  key: "Cache-Control",
                  value: "public, max-age=31536000, immutable",
                },
              ],
            },
          ]
        : [];

    return [
      ...prodStaticCache,
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Service-Worker-Allowed",
            value: "/",
          },
        ],
      },
      {
        source: "/manifest.json",
        headers: [
          {
            key: "Content-Type",
            value: "application/manifest+json; charset=utf-8",
          },
        ],
      },
      {
        source: "/:path*",
        headers: [
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "X-XSS-Protection",
            value: "1; mode=block",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: PERMISSIONS_POLICY,
          },
          {
            key: "Content-Security-Policy",
            value: cspHeader,
          },
          ...devCacheHeaders,
        ],
      },
      {
        source: "/api/:path*",
        headers: [
          {
            key: "Access-Control-Allow-Credentials",
            value: "true",
          },
          {
            key: "Access-Control-Allow-Origin",
            value: "*",
          },
          {
            key: "Access-Control-Allow-Methods",
            value: "GET,DELETE,PATCH,POST,PUT",
          },
          {
            key: "Access-Control-Allow-Headers",
            value: "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/admin", destination: "/panel", permanent: true },
      { source: "/admin/panel", destination: "/panel", permanent: true },
      {
        source: "/admin/ejercicios",
        destination: "/ejercicios",
        permanent: true,
      },
      { source: "/admin/alumnas", destination: "/alumnas", permanent: true },
      {
        source: "/admin/rutinas/nuevo",
        destination: "/rutinas",
        permanent: true,
      },
      { source: "/admin/rutinas", destination: "/rutinas", permanent: true },
      { source: "/planes-landing", destination: "/web-config", permanent: true },
      {
        source: "/planes-landing/:path*",
        destination: "/web-config/:path*",
        permanent: true,
      },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
  },
};

export default bundleAnalyzer(withPWA(pwaConfig)(nextConfig));