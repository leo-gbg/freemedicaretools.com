/**
 * 2027 Medicare reference figures. Educational estimates only.
 * Compliance number check before deploy. Do not treat these as an official determination.
 *
 * Part B standard premium $209.40, Part B deductible $292, and the 2027 Part B and
 * Part D IRMAA brackets (2027 premiums use 2025 modified adjusted gross income):
 * CMS fact sheet, November 17, 2026,
 * https://www.cms.gov/newsroom/fact-sheets/2027-medicare-parts-b-premiums-deductibles
 * Also CMS-8094-N, Federal Register, November 19, 2026, document 2026-23601
 * (https://www.federalregister.gov/documents/full_text/html/2026/11/19/2026-23601.html).
 *
 * Part D national base beneficiary premium $41.33:
 * CMS fact sheet, July 28, 2026,
 * https://www.cms.gov/newsroom/fact-sheets/medicare-part-d-2027-national-average-monthly-bid-amount-information
 * and the CMS bid memo of the same date
 * (https://www.cms.gov/files/document/annual-release-part-d-national-average-monthly-bid-amount-g-pdf.pdf).
 * Social Security collects the Part B premium and IRMAA using these CMS amounts.
 */

export const YEAR = 2027;

export const PART_B_STANDARD_PREMIUM = 209.4;
export const PART_B_DEDUCTIBLE = 292;
export const PART_D_BASE_BENEFICIARY_PREMIUM = 41.33;

/** Part B late enrollment: 10% of standard premium per full 12-month period delayed. */
export const PART_B_LEP_RATE_PER_YEAR = 0.1;

export const AEP = {
  label: "Annual Enrollment Period (AEP)",
  startMonth: 9, // October (0-indexed)
  startDay: 15,
  endMonth: 11, // December
  endDay: 7,
  description:
    "Change Medicare Advantage and Part D plans, or switch between Original Medicare and Advantage. Coverage usually starts January 1.",
};

export const OEP = {
  label: "Medicare Advantage Open Enrollment Period (OEP)",
  startMonth: 0, // January
  startDay: 1,
  endMonth: 2, // March
  endDay: 31,
  description:
    "If you are already in a Medicare Advantage plan on January 1, you may make one change: switch to a different Advantage plan or return to Original Medicare (and join a Part D plan).",
};

export const GEP = {
  label: "General Enrollment Period (GEP)",
  startMonth: 0,
  startDay: 1,
  endMonth: 2,
  endDay: 31,
  description:
    "Sign up for Part A and/or Part B if you missed your Initial Enrollment Period and do not qualify for a Special Enrollment Period. Coverage typically starts the month after you enroll. Late penalties may apply.",
};

export type FilingStatus = "single" | "joint" | "separate";

export type IrmaaBracket = {
  id: string;
  singleMin: number;
  singleMax: number | null;
  jointMin: number;
  jointMax: number | null;
  separateMin: number;
  separateMax: number | null;
  partBTotal: number;
  partBSurcharge: number;
  partDSurcharge: number;
};

/** 2027 IRMAA based on 2025 MAGI (CMS fact sheet, November 17, 2026). */
export const IRMAA_BRACKETS_2027: IrmaaBracket[] = [
  {
    id: "base",
    singleMin: 0,
    singleMax: 112000,
    jointMin: 0,
    jointMax: 224000,
    separateMin: 0,
    separateMax: 112000,
    partBTotal: 209.4,
    partBSurcharge: 0,
    partDSurcharge: 0,
  },
  {
    id: "tier1",
    singleMin: 112000,
    singleMax: 141000,
    jointMin: 224000,
    jointMax: 282000,
    separateMin: 112000,
    separateMax: 388000,
    partBTotal: 293.1,
    partBSurcharge: 83.7,
    partDSurcharge: 15.4,
  },
  {
    id: "tier2",
    singleMin: 141000,
    singleMax: 177000,
    jointMin: 282000,
    jointMax: 354000,
    separateMin: 112000,
    separateMax: 388000,
    partBTotal: 418.8,
    partBSurcharge: 209.4,
    partDSurcharge: 39.7,
  },
  {
    id: "tier3",
    singleMin: 177000,
    singleMax: 212000,
    jointMin: 354000,
    jointMax: 424000,
    separateMin: 112000,
    separateMax: 388000,
    partBTotal: 544.4,
    partBSurcharge: 335,
    partDSurcharge: 64,
  },
  {
    id: "tier4",
    singleMin: 212000,
    singleMax: 500000,
    jointMin: 424000,
    jointMax: 750000,
    separateMin: 112000,
    separateMax: 388000,
    partBTotal: 670,
    partBSurcharge: 460.6,
    partDSurcharge: 88.3,
  },
  {
    id: "tier5",
    singleMin: 500000,
    singleMax: null,
    jointMin: 750000,
    jointMax: null,
    separateMin: 388000,
    separateMax: null,
    partBTotal: 711.8,
    partBSurcharge: 502.4,
    partDSurcharge: 96.4,
  },
];

export const DISCLAIMER =
  "Educational estimates only—not Medicare, CMS, or Social Security advice. Figures use published 2027 reference amounts and can change. A licensed agent can review your situation before you choose or change coverage.";
