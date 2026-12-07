import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canConfirmWorksheetEmail,
  initialEmailDialog,
  reduceEmailDialog,
} from "./worksheet-email-dialog.ts";

describe("worksheet email dialog", () => {
  it("does not send when the dialog opens or is cancelled", () => {
    const opened = reduceEmailDialog(initialEmailDialog(), { type: "open" });
    assert.equal(opened.post, false);
    assert.equal(opened.state.open, true);
    assert.equal(canConfirmWorksheetEmail(opened.state), true);

    const cancelled = reduceEmailDialog(opened.state, { type: "cancel" });
    assert.equal(cancelled.post, false);
    assert.equal(cancelled.state.open, false);
  });

  it("treats Send to agent as consent and posts immediately", () => {
    const opened = reduceEmailDialog(initialEmailDialog(), { type: "open" }).state;
    const sending = reduceEmailDialog(opened, { type: "confirm" });
    assert.equal(sending.post, true);
    assert.equal(sending.state.phase, "sending");

    const again = reduceEmailDialog(sending.state, { type: "confirm" });
    assert.equal(again.post, false);

    const cancelledWhileSending = reduceEmailDialog(sending.state, { type: "cancel" });
    assert.equal(cancelledWhileSending.post, false);
    assert.equal(cancelledWhileSending.state.open, true);
  });
});
