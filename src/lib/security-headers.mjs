/**
 * Security headers for this statically prerendered Next.js site.
 *
 * script-src and style-src allow 'unsafe-inline' because App Router pages ship
 * inline flight data (`self.__next_f`) and a few style attributes. A per-request
 * nonce would force every page to render dynamically. Production does not allow
 * 'unsafe-eval'. Dev adds eval and the HMR websocket so `next dev` still runs.
 *
 * Pages refuse to be framed. The class PDF is the exception: /classes/slides
 * embeds it, so that response is overridden later with frame-ancestors 'self'.
 */

const PERMISSIONS_POLICY = [
  "accelerometer=()",
  "camera=()",
  "geolocation=()",
  "gyroscope=()",
  "magnetometer=()",
  "microphone=()",
  "payment=()",
  "usb=()",
  "browsing-topics=()",
].join(", ");

/**
 * @param {Array<[string, string]>} directives
 */
function csp(directives) {
  return directives
    .map(([name, value]) => (value ? `${name} ${value}` : name))
    .join("; ");
}

/**
 * @param {{ dev?: boolean }} [opts]
 */
export function contentSecurityPolicy({ dev = false } = {}) {
  return csp([
    ["default-src", "'self'"],
    ["base-uri", "'self'"],
    ["object-src", "'none'"],
    ["frame-ancestors", "'none'"],
    ["frame-src", "'self'"],
    ["form-action", "'self'"],
    [
      "script-src",
      dev ? "'self' 'unsafe-inline' 'unsafe-eval'" : "'self' 'unsafe-inline'",
    ],
    ["style-src", "'self' 'unsafe-inline'"],
    ["img-src", "'self' data: blob:"],
    ["font-src", "'self'"],
    ["connect-src", dev ? "'self' ws: wss:" : "'self'"],
    ["worker-src", "'self'"],
    ["manifest-src", "'self'"],
    ["media-src", "'self'"],
    ...(dev ? [] : [["upgrade-insecure-requests", ""]]),
  ]);
}

/** Framing policy for the class PDF. Replaces the document CSP on that path. */
export function pdfContentSecurityPolicy() {
  return csp([
    ["default-src", "'none'"],
    ["base-uri", "'none'"],
    ["form-action", "'none'"],
    ["frame-ancestors", "'self'"],
  ]);
}

/**
 * @param {{ dev?: boolean }} [opts]
 */
export function documentSecurityHeaders({ dev = false } = {}) {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy({ dev }) },
    {
      key: "Strict-Transport-Security",
      value: "max-age=31536000; includeSubDomains",
    },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: PERMISSIONS_POLICY },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
}

/** Same header keys as the document policy so Next's later match replaces them. */
export function pdfSecurityHeaderOverrides() {
  return [
    { key: "Content-Security-Policy", value: pdfContentSecurityPolicy() },
    { key: "X-Frame-Options", value: "SAMEORIGIN" },
    { key: "X-Robots-Tag", value: "noindex, nofollow" },
  ];
}
