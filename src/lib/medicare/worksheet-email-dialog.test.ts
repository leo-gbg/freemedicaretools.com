import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canConfirmWorksheetEmail,
  initialEmailDialog,
  reduceEmailDialog,
} from "./worksheet-email-dialog.ts";

describe("worksheet email dialog", () => {
  it("starts unchecked and does not send when the dialog opens or is cancelled", () => {
    const opened = reduceEmailDialog(initialEmailDialog(), { type: "open" });
    assert.equal(opened.post, false);
    assert.equal(opened.state.open, true);
    assert.equal(opened.state.consentChecked, false);
    assert.equal(canConfirmWorksheetEmail(opened.state), false);

    const checked = reduceEmailDialog(opened.state, { type: "setConsent", checked: true });
    assert.equal(checked.post, false);
    const cancelled = reduceEmailDialog(checked.state, { type: "cancel" });
    assert.equal(cancelled.post, false);
    assert.equal(cancelled.state.open, false);
    assert.equal(cancelled.state.consentChecked, false);
  });

  it("posts only after the consent box is checked", () => {
    const opened = reduceEmailDialog(initialEmailDialog(), { type: "open" }).state;
    const blocked = reduceEmailDialog(opened, { type: "confirm" });
    assert.equal(blocked.post, false);
    assert.equal(blocked.state.phase, "ready");

    const ready = reduceEmailDialog(opened, { type: "setConsent", checked: true }).state;
    assert.equal(canConfirmWorksheetEmail(ready), true);
    const sending = reduceEmailDialog(ready, { type: "confirm" });
    assert.equal(sending.post, true);
    assert.equal(sending.state.phase, "sending");
    const again = reduceEmailDialog(sending.state, { type: "confirm" });
    assert.equal(again.post, false);

    const cancelledWhileSending = reduceEmailDialog(sending.state, { type: "cancel" });
    assert.equal(cancelledWhileSending.post, false);
    assert.equal(cancelledWhileSending.state.open, true);
  });
});
