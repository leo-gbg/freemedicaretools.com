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

  it("lists the remaining official resources in the enrollment order", () => {
    assert.equal(MEDICARE_GOV_RESOURCES.length, 8);
    assert.deepEqual(
      MEDICARE_GOV_RESOURCES.map((resource) => resource.href),
      [
        "https://www.medicare.gov/basics/get-started-with-medicare",
        "https://www.medicare.gov/medicare-and-you",
        "https://www.medicare.gov/basics/get-started-with-medicare/sign-up/when-can-i-sign-up-for-medicare",
        "https://www.ssa.gov/medicare/sign-up",
        "https://www.medicare.gov/account/login/help",
        "https://www.medicare.gov/coverage",
        "https://www.medicare.gov/eligibilitypremiumcalc",
        "https://www.medicare.gov/talk-to-someone",
      ],
    );
    assert.equal(
      MEDICARE_GOV_RESOURCES.some((resource) => resource.href.includes("plan-compare")),
      false,
    );
    for (const resource of MEDICARE_GOV_RESOURCES) {
      const host = new URL(resource.href).host;
      assert.ok(ALLOWED_HOSTS.has(host), resource.href);
      assert.ok(resource.intro.length > 40);
    }
  });

  it("adds the counseling agent line with a tel link and keeps the SHIP intro", () => {
    const counseling = MEDICARE_GOV_RESOURCES.find(
      (resource) => resource.title === "Free Medicare counseling",
    );
    assert.ok(counseling);
    assert.equal(counseling.agentHelp, true);
    assert.equal(
      counseling.intro,
      "Find your State Health Insurance Assistance Program (SHIP), which offers free, personalized help with Medicare questions. This page also explains how to contact Medicare and Social Security.",
    );
    assert.equal(
      `${MEDICARE_GOV_RESOURCES_PAGE.counselingAgentLead}${MEDICARE_GOV_RESOURCES_PAGE.counselingAgentPhoneDisplay}${MEDICARE_GOV_RESOURCES_PAGE.counselingAgentTail}`,
      "Leo Adaoag, licensed insurance agent: help comparing the Medicare plans he represents, at no cost to you. He is paid by insurance companies, not by you. 702-627-2605 (TTY 711).",
    );
    assert.equal(MEDICARE_GOV_RESOURCES_PAGE.counselingAgentPhoneHref, "tel:+17026272605");
    assert.match(PAGE_SOURCE, /tel:\+17026272605|counselingAgentPhoneHref/);
    assert.doesNotMatch(
      `${counseling.intro} ${MEDICARE_GOV_RESOURCES_PAGE.counselingAgentLead}`,
      /unbiased|neutral|official/i,
    );
  });

  it("embeds the enrollment infographic after the enrollment items", () => {
    assert.match(PAGE_SOURCE, /\/brand\/how-to-enroll-in-medicare\.webp/);
    assert.match(
      PAGE_SOURCE,
      /How to enroll in Medicare: 7 steps from your first enrollment window to free help\./,
    );
    assert.match(PAGE_SOURCE, /\/downloads\/how-to-enroll-in-medicare\.pdf/);
    assert.match(PAGE_SOURCE, /Download the printable version \(PDF\)/);
    assert.match(PAGE_SOURCE, /from "next\/image"/);
    const pdf = readFileSync(
      path.join(process.cwd(), "public/downloads/how-to-enroll-in-medicare.pdf"),
    );
    assert.equal(pdf.subarray(0, 5).toString("utf8"), "%PDF-");
    const image = readFileSync(
      path.join(process.cwd(), "public/brand/how-to-enroll-in-medicare.webp"),
    );
    assert.equal(image.subarray(0, 4).toString("ascii"), "RIFF");
    assert.equal(image.subarray(8, 12).toString("ascii"), "WEBP");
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
