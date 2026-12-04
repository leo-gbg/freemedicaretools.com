import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  contentSecurityPolicy,
  documentSecurityHeaders,
  pdfContentSecurityPolicy,
} from "./security-headers.mjs";

describe("security headers", () => {
  it("locks down production documents", () => {
    const csp = contentSecurityPolicy({ dev: false });
    assert.match(csp, /default-src 'self'/);
    assert.match(csp, /frame-ancestors 'none'/);
    assert.match(csp, /frame-src 'self'/);
    assert.match(csp, /object-src 'none'/);
    assert.match(csp, /base-uri 'self'/);
    assert.match(csp, /form-action 'self'/);
    assert.match(csp, /script-src 'self' 'unsafe-inline'(?! 'unsafe-eval')/);
    assert.match(csp, /style-src 'self' 'unsafe-inline'/);
    assert.match(csp, /upgrade-insecure-requests/);
    assert.doesNotMatch(csp, /unsafe-eval/);

    const headers = Object.fromEntries(
      documentSecurityHeaders({ dev: false }).map((header) => [header.key, header.value]),
    );
    assert.equal(headers["X-Frame-Options"], "DENY");
    assert.equal(headers["X-Content-Type-Options"], "nosniff");
    assert.equal(headers["Referrer-Policy"], "strict-origin-when-cross-origin");
    assert.equal(headers["Cross-Origin-Opener-Policy"], "same-origin");
    assert.match(headers["Strict-Transport-Security"], /max-age=31536000; includeSubDomains/);
    assert.doesNotMatch(headers["Strict-Transport-Security"], /preload/);
    for (const feature of ["camera", "microphone", "geolocation", "payment", "usb"]) {
      assert.match(headers["Permissions-Policy"], new RegExp(`${feature}=\\(\\)`));
    }
  });

  it("keeps the dev server usable", () => {
    const csp = contentSecurityPolicy({ dev: true });
    assert.match(csp, /script-src 'self' 'unsafe-inline' 'unsafe-eval'/);
    assert.match(csp, /connect-src 'self' ws: wss:/);
    assert.doesNotMatch(csp, /upgrade-insecure-requests/);
  });

  it("lets this site frame the class PDF and blocks every other site", () => {
    const csp = pdfContentSecurityPolicy();
    assert.match(csp, /frame-ancestors 'self'/);
    assert.doesNotMatch(csp, /frame-ancestors 'none'/);
  });

  it("still has the class slides PDF", () => {
    const bytes = readFileSync(path.join(process.cwd(), "content/classes/medicare101-v6.pdf"));
    assert.equal(bytes.subarray(0, 5).toString("utf8"), "%PDF-");
    assert.ok(bytes.length > 100_000);
  });
});
