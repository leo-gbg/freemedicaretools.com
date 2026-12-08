import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BROKERAGE_FOOTER_LINE,
  LICENSED_STATES,
  LICENSED_STATES_SENTENCE,
  licensedStateCodes,
} from "./licensed-states.ts";

describe("licensed states", () => {
  it("uses the compliance list, with the Idaho caveat and no state count", () => {
    assert.equal(
      LICENSED_STATES,
      "Licensed in NV, CA, TX, HI, UT, ID (ID licensed to Leopoldo Adaoag)",
    );
    assert.equal(
      BROKERAGE_FOOTER_LINE,
      "Guardian Benefits Group, an independent insurance brokerage · Leo Adaoag, MBA, RSSA®, licensed insurance agent · NPN 21173691 · Licensed in NV, CA, TX, HI, UT, ID (ID licensed to Leopoldo Adaoag) · 702-627-2605 (TTY 711)",
    );
    assert.equal(
      LICENSED_STATES_SENTENCE,
      "Licensed in NV, CA, TX, HI, UT and ID (ID licensed to Leopoldo Adaoag)",
    );
    assert.doesNotMatch(LICENSED_STATES, /\(health\)/);
    assert.doesNotMatch(LICENSED_STATES_SENTENCE, /\(health\)/);
    assert.deepEqual(licensedStateCodes(), ["NV", "CA", "TX", "HI", "UT", "ID"]);
    assert.doesNotMatch(LICENSED_STATES, /\b(five|six|\d+)\s+states\b/i);
    assert.doesNotMatch(BROKERAGE_FOOTER_LINE, /\b(five|six|\d+)\s+states\b/i);
  });
});
