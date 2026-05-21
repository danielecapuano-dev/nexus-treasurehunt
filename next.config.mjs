/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: "X-DNS-Prefetch-Control", value: "off" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      "frame-src 'self' blob: https://www.youtube-nocookie.com https://player.vimeo.com",
      "connect-src 'self'",
      "media-src 'none'",
    ].join("; "),
  },
];

const nextConfig = {
  productionBrowserSourceMaps: false,
  poweredByHeader: false,
  compress: true,
  trailingSlash: false,

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },

  // v1 TODO: uncomment for Vercel deployment to include content/ in the bundle
  // experimental: {
  //   outputFileTracingIncludes: {
  //     "/api/**": ["./content/**/*"],
  //   },
  // },
};

export default nextConfig;
