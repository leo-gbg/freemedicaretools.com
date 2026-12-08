/**
 * Licensed-state list. Edit this one string when the owner decides on Idaho.
 * Do not publish a count of states.
 *
 * If Idaho comes off, replace this with:
 * "Licensed in NV, CA, TX, HI, UT"
 */
export const LICENSED_STATES =
  "Licensed in NV, CA, TX, HI, UT, ID (ID licensed to Leopoldo Adaoag)";

/** Sentence form for /classes and the Organization description. Same states, with "and" before ID. */
export const LICENSED_STATES_SENTENCE =
  "Licensed in NV, CA, TX, HI, UT and ID (ID licensed to Leopoldo Adaoag)";

/** Footer line under "Powered by". The state list is LICENSED_STATES. */
export const BROKERAGE_FOOTER_LINE = `Guardian Benefits Group, an independent insurance brokerage · Leo Adaoag, MBA, RSSA®, licensed insurance agent · NPN 21173691 · ${LICENSED_STATES} · 702-627-2605 (TTY 711)`;

/** Two-letter codes in LICENSED_STATES, in order, without the repeated Idaho caveat. */
export function licensedStateCodes(list = LICENSED_STATES): string[] {
  const codes: string[] = [];
  for (const match of list.matchAll(/\b[A-Z]{2}\b/g)) {
    const code = match[0];
    if (!codes.includes(code)) codes.push(code);
  }
  return codes;
}
