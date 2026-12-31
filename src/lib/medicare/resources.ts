export type MedicareGovResource = {
  title: string;
  intro: string;
  href: string;
  agentHelp?: boolean;
};

/** Website copy from the Dec 30, 2026 Medicare.gov resources draft, with Leo's Dec 31 order. */
export const MEDICARE_GOV_RESOURCES_PAGE = {
  heading: "Medicare.gov resources",
  intro:
    "Learning how Medicare works is easier when you know where to look. These handbooks, guides and tools come from Medicare.gov and the Social Security Administration (SSA). Use them to explore your questions at your own pace.",
  questionsHeading: "Questions about Medicare?",
  ctaLabel: "Book a free consult",
  ctaHref: "https://calendar.app.google/CEnDfzoQbNBMAduz9",
  phoneLine:
    "Call 702-627-2605 (TTY 711). By calling, you will be connected to a licensed insurance agent.",
  disclaimerHeading: "Disclaimer",
  notAffiliated:
    "These links go to official government websites. freemedicaretools.com is not affiliated with or endorsed by Medicare, the Centers for Medicare & Medicaid Services (CMS), the Social Security Administration (SSA) or any government agency.",
  counselingAgentLead:
    "Leo Adaoag, licensed insurance agent: help comparing the Medicare plans he represents, at no cost to you. He is paid by insurance companies, not by you. ",
  counselingAgentPhoneDisplay: "702-627-2605",
  counselingAgentPhoneHref: "tel:+17026272605",
  counselingAgentTail: " (TTY 711).",
} as const;

export const MEDICARE_GOV_RESOURCES: MedicareGovResource[] = [
  {
    title: "Getting started with Medicare",
    intro:
      "Follow a step-by-step guide based on your situation, including whether you receive Social Security benefits before or after turning 65. The page also explains that some people get Medicare automatically while others need to sign up.",
    href: "https://www.medicare.gov/basics/get-started-with-medicare",
  },
  {
    title: "Medicare & You handbook",
    intro:
      "This annual handbook explains Medicare benefits, costs, rights and protections. You can download the latest version or learn about electronic, large print and other formats.",
    href: "https://www.medicare.gov/medicare-and-you",
  },
  {
    title: "When to sign up for Medicare",
    intro:
      "Answer a few questions to learn when you can sign up for Medicare. The page also introduces Special Enrollment Periods, which may be available if you miss an enrollment period.",
    href: "https://www.medicare.gov/basics/get-started-with-medicare/sign-up/when-can-i-sign-up-for-medicare",
  },
  {
    title: "Parts A & B through Social Security",
    intro:
      "Social Security handles sign-ups for Medicare Part A (Hospital Insurance) and Part B (Medical Insurance). This page explains who can get Medicare and how Social Security is involved.",
    href: "https://www.ssa.gov/medicare/sign-up",
  },
  {
    title: "Creating a Medicare.gov account",
    intro:
      "This guide explains the options for creating or logging in to a secure Medicare account and verifying your identity. You'll need your Medicare Number, which you receive after signing up for Medicare.",
    href: "https://www.medicare.gov/account/login/help",
  },
  {
    title: "What Medicare covers",
    intro:
      "Look up a specific test, item or health care service to see whether Medicare covers it. Learn what can affect the amount you pay for that care.",
    href: "https://www.medicare.gov/coverage",
  },
  {
    title: "Medicare eligibility & premium calculator",
    intro:
      "Get an estimate of when you'll be eligible for Medicare. The calculator also estimates the premium you could pay.",
    href: "https://www.medicare.gov/eligibilitypremiumcalc",
  },
  {
    title: "Free Medicare counseling",
    intro:
      "Find your State Health Insurance Assistance Program (SHIP), which offers free, personalized help with Medicare questions. This page also explains how to contact Medicare and Social Security.",
    href: "https://www.medicare.gov/talk-to-someone",
    agentHelp: true,
  },
];
