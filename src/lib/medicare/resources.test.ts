import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { TPMO_TEXT } from "./tpmo.ts";
import { MEDICARE_GOV_RESOURCES, MEDICARE_GOV_RESOURCES_PAGE } from "./resources.ts";

const PAGE_SOURCE = readFileSync(path.join(process.cwd(), "src/app/resources/page.tsx"), "utf8");
const ALLOWED_HOSTS = new Set(["www.medicare.gov", "www.ssa.gov"]);

describe("Medicare.gov resources copy", () => {
  it("keeps the approved heading, intro, CTA, phone line, and not-affiliated line", () => {
    assert.equal(MEDICARE_GOV_RESOURCES_PAGE.heading, "Medicare.gov resources");
    assert.equal(
      MEDICARE_GOV_RESOURCES_PAGE.intro,
      "Learning how Medicare works is easier when you know where to look. These handbooks, guides and tools come from Medicare.gov and the Social Security Administration (SSA). Use them to explore your questions at your own pace.",
    );
    assert.equal(MEDICARE_GOV_RESOURCES_PAGE.questionsHeading, "Questions about Medicare?");
    assert.equal(MEDICARE_GOV_RESOURCES_PAGE.ctaLabel, "Book a free consult");
    assert.equal(
      MEDICARE_GOV_RESOURCES_PAGE.ctaHref,
      "https://calendar.app.google/CEnDfzoQbNBMAduz9",
    );
    assert.equal(
      MEDICARE_GOV_RESOURCES_PAGE.phoneLine,
      "Call 702-627-2605 (TTY 711). By calling, you will be connected to a licensed insurance agent.",
    );
    assert.equal(
      MEDICARE_GOV_RESOURCES_PAGE.notAffiliated,
      "These links go to official government websites. freemedicaretools.com is not affiliated with or endorsed by Medicare, the Centers for Medicare & Medicaid Services (CMS), the Social Security Administration (SSA) or any government agency.",
    );
  });

  it("lists the nine official resources with the approved intros", () => {
    assert.equal(MEDICARE_GOV_RESOURCES.length, 9);
    assert.deepEqual(
      MEDICARE_GOV_RESOURCES.map((resource) => resource.href),
      [
        "https://www.medicare.gov/medicare-and-you",
        "https://www.medicare.gov/account/login/help",
        "https://www.ssa.gov/medicare/sign-up",
        "https://www.medicare.gov/plan-compare/",
        "https://www.medicare.gov/coverage",
        "https://www.medicare.gov/eligibilitypremiumcalc",
        "https://www.medicare.gov/talk-to-someone",
        "https://www.medicare.gov/basics/get-started-with-medicare",
        "https://www.medicare.gov/basics/get-started-with-medicare/sign-up/when-can-i-sign-up-for-medicare",
      ],
    );
    for (const resource of MEDICARE_GOV_RESOURCES) {
      const host = new URL(resource.href).host;
      assert.ok(ALLOWED_HOSTS.has(host), resource.href);
      assert.ok(resource.intro.length > 40);
    }
  });

  it("uses the site TPMO disclaimer and drops editor markers from the page", () => {
    assert.match(PAGE_SOURCE, /TPMO_TEXT/);
    assert.doesNotMatch(PAGE_SOURCE, /\[Web: verify by hand\]/);
    assert.doesNotMatch(PAGE_SOURCE, /TODO/);
    assert.doesNotMatch(JSON.stringify(MEDICARE_GOV_RESOURCES_PAGE), /\[Web: verify by hand\]/);
    assert.doesNotMatch(TPMO_TEXT, /\b\d+\s+(organizations|products)\b/i);
    assert.match(TPMO_TEXT, /We do not offer every plan available in your area/);
  });
});
