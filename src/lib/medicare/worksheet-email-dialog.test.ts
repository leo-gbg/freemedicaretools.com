import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { WORKSHEET_SEND_DIALOG_TEXT, WORKSHEET_SMS_CONSENT_TEXT } from "./worksheet-email.ts";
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

  it("uses the compliance send dialog and keeps texts on a separate optional line", () => {
    assert.equal(
      WORKSHEET_SEND_DIALOG_TEXT,
      "Send to agent emails everything on this worksheet (your contact details, date of birth, Medicare number (MBI) or Medicaid ID if you entered one, coverage answers, prescriptions, doctors, and notes) to Leo Adaoag, a licensed insurance agent, at agent@freemedicaretools.com. It travels by regular email, with a PDF copy attached. If you'd rather not send your Medicare number by email, leave that box blank and Leo can ask for it by phone. Don't include your Social Security number or bank or card details. Sending is optional. You can call 702-627-2605 (TTY 711) instead.",
    );
    assert.equal(WORKSHEET_SEND_DIALOG_TEXT.includes("automated"), false);
    assert.equal(WORKSHEET_SEND_DIALOG_TEXT.includes("secure"), false);
    assert.equal(WORKSHEET_SEND_DIALOG_TEXT.includes("encrypted"), false);
    assert.match(WORKSHEET_SMS_CONSENT_TEXT, /optional/);
    assert.match(WORKSHEET_SMS_CONSENT_TEXT, /STOP/);
    assert.equal(WORKSHEET_SMS_CONSENT_TEXT.includes("automated"), false);
  });
});
