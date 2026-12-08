import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { lookupIrmaa } from "./decisions.ts";

describe("lookupIrmaa top cliff", () => {
  it("puts exactly $500,000 single in the top tier", () => {
    assert.equal(lookupIrmaa(499999, "single").partBTotal, 670);
    assert.equal(lookupIrmaa(500000, "single").partBTotal, 711.8);
    assert.equal(lookupIrmaa(500000, "single").partDSurcharge, 96.4);
    assert.equal(lookupIrmaa(500001, "single").partBTotal, 711.8);
  });

  it("puts exactly $750,000 joint in the top tier", () => {
    assert.equal(lookupIrmaa(749999, "joint").partBTotal, 670);
    assert.equal(lookupIrmaa(750000, "joint").partBTotal, 711.8);
    assert.equal(lookupIrmaa(750001, "joint").partDSurcharge, 96.4);
  });

  it("keeps the lower inclusive cutoffs", () => {
    assert.equal(lookupIrmaa(112000, "single").partBTotal, 209.4);
    assert.equal(lookupIrmaa(112001, "single").partBTotal, 293.1);
    assert.equal(lookupIrmaa(112001, "single").partDSurcharge, 15.4);
    assert.equal(lookupIrmaa(212000, "single").partBTotal, 544.4);
    assert.equal(lookupIrmaa(212001, "single").partBTotal, 670);
    assert.equal(lookupIrmaa(212001, "single").partDSurcharge, 88.3);
  });

  it("keeps married filing separately at $388,000 in the top tier", () => {
    assert.equal(lookupIrmaa(112000, "separate").partBTotal, 209.4);
    assert.equal(lookupIrmaa(112001, "separate").partBTotal, 670);
    assert.equal(lookupIrmaa(112001, "separate").partDSurcharge, 88.3);
    assert.equal(lookupIrmaa(387999, "separate").partBTotal, 670);
    assert.equal(lookupIrmaa(388000, "separate").partBTotal, 711.8);
    assert.equal(lookupIrmaa(388000, "separate").partDSurcharge, 96.4);
  });
});
