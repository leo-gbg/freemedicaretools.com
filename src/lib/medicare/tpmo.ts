/**
 * Standardized TPMO disclaimer (42 CFR 422.2267(e)(41) / 423.2267(e)(41), as amended eff. June 1, 2026).
 * Counts are given at the point of contact (calls, emails, SOA).
 * Do not add a SHIP clause. The current statement is the required text.
 */
const TPMO_AREA =
  "We do not offer every plan available in your area. The number of organizations and products we represent varies by area. Please contact Medicare.gov or 1-800-MEDICARE to get information on all of your options.";

const TPMO_CALL =
  "Call 702-627-2605 (TTY 711) and we'll tell you how many organizations and products we represent where you live.";

/** Area line, then the call line directly under it. */
export const TPMO_DISCLAIMER = `${TPMO_AREA}\n${TPMO_CALL}`;

/** Medicare hours. Shown last. */
export const TPMO_COUNTS =
  "1-800-MEDICARE is available 24 hours a day, 7 days a week (TTY 1-877-486-2048).";

/** One disclaimer: area line, call line, then Medicare hours. */
export const TPMO_TEXT = `${TPMO_DISCLAIMER}\n${TPMO_COUNTS}`;
