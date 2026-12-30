import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const ROOT = process.cwd();
const HEADSHOT = path.join(ROOT, "public/brand/leo-adaoag-headshot.webp");
const HOME = path.join(ROOT, "src/app/page.tsx");
const ALT =
  "Leo Adaoag, MBA, RSSA®, Founder and licensed insurance broker at Guardian Benefits Group";

describe("Leo headshot", () => {
  it("ships a 3:4 WebP under 80 KB", () => {
    const bytes = readFileSync(HEADSHOT);
    assert.equal(bytes.subarray(0, 4).toString("ascii"), "RIFF");
    assert.equal(bytes.subarray(8, 12).toString("ascii"), "WEBP");
    assert.ok(bytes.length < 80 * 1024, `headshot is ${bytes.length} bytes`);

    // VP8X / VP8 / VP8L: confirm portrait 3:4 from the WebP header when present.
    const chunk = bytes.subarray(12, 16).toString("ascii");
    if (chunk === "VP8X") {
      const width = 1 + bytes.readUIntLE(24, 3);
      const height = 1 + bytes.readUIntLE(27, 3);
      assert.equal(width * 4, height * 3);
    }
  });

  it("places the approved alt text on the homepage who box", () => {
    const source = readFileSync(HOME, "utf8");
    assert.match(source, /id="who"/);
    assert.match(source, /\/brand\/leo-adaoag-headshot\.webp/);
    assert.match(source, new RegExp(ALT.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.match(source, /Who built these tools/);
    assert.match(source, /Leo Adaoag, MBA, RSSA®, NPN 21173691/);
  });
});
