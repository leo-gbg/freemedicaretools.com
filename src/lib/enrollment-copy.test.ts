import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { aepCountdown } from "./visual.ts";

describe("enrollment card copy", () => {
  it("uses Annual Enrollment during October 15 through December 7", () => {
    const open = aepCountdown(new Date(2026, 9, 15));
    assert.equal(open.phase, "open");
    assert.equal(open.headline, "Annual Enrollment ends December 7.");
    assert.equal(
      open.detail,
      "The Medicare Annual Enrollment Period runs Oct 15 – Dec 7. Changes start Jan 1.",
    );
    assert.equal(aepCountdown(new Date(2026, 11, 7)).phase, "open");
  });

  it("uses Medicare Advantage Open Enrollment from January 1 through March 31", () => {
    const start = aepCountdown(new Date(2027, 0, 1));
    const end = aepCountdown(new Date(2027, 2, 31));
    assert.equal(start.phase, "ma-oep");
    assert.equal(end.phase, "ma-oep");
    assert.equal(start.headline, "Medicare Advantage Open Enrollment: Jan 1 – Mar 31.");
    assert.equal(
      start.detail,
      "If you're already in a Medicare Advantage plan, you can make one change in this window: switch to another Medicare Advantage plan, or go back to Original Medicare and join a separate drug plan. Other changes outside these periods depend on whether you qualify for a Special Enrollment Period.",
    );
  });

  it("counts down to Annual Enrollment outside those windows and does not say Open Enrollment ends", () => {
    const afterAep = aepCountdown(new Date(2026, 11, 8));
    const spring = aepCountdown(new Date(2027, 3, 1));
    assert.equal(afterAep.phase, "upcoming");
    assert.equal(spring.phase, "upcoming");
    assert.match(afterAep.headline, /days until AEP opens|AEP opens tomorrow/);
    assert.equal(afterAep.detail, "Annual Enrollment runs Oct 15 – Dec 7. Changes start Jan 1.");
    for (const phase of [afterAep, spring, aepCountdown(new Date(2026, 9, 20))]) {
      assert.doesNotMatch(phase.headline, /Open Enrollment ends/);
      assert.doesNotMatch(phase.detail, /Open Enrollment ends/);
    }
  });
});
