import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { OFFICIAL_SOURCE_SENTENCE } from "./official.ts";
import { TPMO_DISCLAIMER } from "./tpmo.ts";
import { WORKSHEET_CONSENT_TEXT, WORKSHEET_EMAIL_DISCLOSURE } from "./worksheet-email.ts";
import { emptyWorksheet, type ClientWorksheet } from "./client-worksheet.ts";
import { renderWorksheetPdf } from "./worksheet-pdf.ts";
import { PRINT_RETENTION } from "./worksheet-sheet.ts";

function sampleWorksheet(): ClientWorksheet {
  const data = emptyWorksheet();
  data.firstName = "Jordan";
  data.lastName = "Sample";
  data.preferredName = "Jordan";
  data.phone = "(555) 010-0199";
  data.email = "jordan.sample@example.com";
  data.addressLine1 = "123 Example Ave";
  data.addressLine2 = "Apt 4";
  data.city = "Las Vegas";
  data.state = "NV";
  data.zip = "89101";
  data.county = "Clark";
  data.dateOfBirth = "1955-06-15";
  data.partAEffective = "2024-07-01";
  data.partBEffective = "2024-07-01";
  data.hasMedicare = true;
  data.hasVaBenefits = false;
  data.hasSsi = false;
  data.hasMsp = false;
  data.hasExtraHelp = false;
  data.mbi = "1EG4-TE5-MK73";
  data.medicaidId = "MED-EXAMPLE-9";
  data.hasMedicaid = true;
  data.gender = "Female";
  data.otherCoverageNotes = "Spouse plan ended last year";
  data.notesForAgent = "Fake test worksheet. No real client.";
  data.completedAt = "November 24, 2026 at 1:00 AM";
  data.prescriptions = [
    { id: "rx-1", name: "Examplevastatin", dosage: "10 mg", frequency: "once daily", genericsOk: true },
    { id: "rx-2", name: "Pretendpril", dosage: "5 mg", frequency: "twice daily", genericsOk: false },
  ];
  data.providers = [
    {
      id: "dr-1",
      name: "Dr. Pat Example",
      practice: "Example Clinic",
      specialistType: "PCP",
      address: "Las Vegas",
      mustKeep: true,
    },
    {
      id: "dr-2",
      name: "Dr. Sam Placeholder",
      practice: "Sample Heart",
      specialistType: "Cardiology",
      address: "Henderson",
      mustKeep: false,
    },
  ];
  return data;
}

/** pdfkit writes WinAnsi text as hex strings split by kerning adjustments. */
function pdfPageCount(buffer: Buffer): number {
  return buffer.toString("latin1").match(/\/Type\s*\/Page(?!s)/g)?.length ?? 0;
}

function pdfText(buffer: Buffer): string {
  const raw = buffer.toString("latin1");
  let text = "";
  for (const match of raw.matchAll(/<([0-9A-Fa-f]+)>/g)) {
    const hex = match[1];
    if (hex.length % 2 !== 0) continue;
    for (let index = 0; index < hex.length; index += 2) {
      text += String.fromCharCode(Number.parseInt(hex.slice(index, index + 2), 16));
    }
  }
  return text;
}

describe("renderWorksheetPdf", () => {
  it("builds an in-memory PDF that contains every entered field", async () => {
    const data = sampleWorksheet();
    const pdf = await renderWorksheetPdf(data);
    assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
    assert.equal(pdfPageCount(pdf), 2);
    const text = pdfText(pdf);
    for (const line of [
      "Name & contact",
      "Your benefits",
      "Prescriptions",
      "Doctors & specialists",
      "Notes",
      "STATE / ZIP",
      "NV 89101",
      "Jordan Sample",
      "Examplevastatin",
      "Dr. Pat Example",
      "DRUG NAME",
      "PRACTICE / CLINIC",
      "1EG4-TE5-MK73",
      "MED-EXAMPLE-9",
      "Page 1 of 2",
      "Page 2 of 2",
    ]) {
      assert.ok(text.includes(line), `missing PDF line: ${line}`);
    }
    assert.equal(text.includes("ZIP:"), false);
    assert.equal(text.includes("Generated because the visitor clicked Email to agent"), false);
    assert.equal(text.includes("Made in your browser"), false);
    assert.equal(text.includes("This page doesn't save what you type"), false);
    assert.equal(text.includes(WORKSHEET_EMAIL_DISCLOSURE[0]), false);
    assert.equal(text.includes(OFFICIAL_SOURCE_SENTENCE), false);
    assert.equal(text.includes("Guardian Benefits Group"), false);
    assert.equal(text.includes("Powered by"), false);
    assert.equal(text.includes(TPMO_DISCLAIMER), false);
    assert.equal(text.includes("8 organizations"), false);
    assert.equal(text.includes("Nothing you typed was sent to or stored by the site."), false);
    assert.equal(
      WORKSHEET_CONSENT_TEXT,
      "By clicking Send to agent, I agree that Leo Adaoag, a licensed insurance agent, may use what I share to compare Medicare plans for me and may contact me about that by phone call or email at the phone number and email I gave. Consent is not required to purchase. This is not an enrollment. Before we discuss Medicare Advantage or Part D plans, we will ask you to complete a Scope of Appointment. For official information and to compare all plans in your area, visit Medicare.gov or call 1-800-MEDICARE (TTY 1-877-486-2048).",
    );
    assert.ok(text.includes("Generic OK"));
    assert.ok(text.includes("Brand only"));
    assert.ok(text.includes("Must keep"));
    assert.ok(text.includes("Flexible"));
  });

  it("continues a long worksheet on page 3 without turning ZIP into a heading", async () => {
    const data = sampleWorksheet();
    data.prescriptions = Array.from({ length: 15 }, (_, index) => ({
      id: `rx-${index}`,
      name: `Exampledrug${index + 1}`,
      dosage: "10 mg",
      frequency: "daily",
      genericsOk: index % 2 === 0,
    }));
    const pdf = await renderWorksheetPdf(data);
    assert.equal(pdfPageCount(pdf), 3);
    const text = pdfText(pdf);
    assert.ok(text.includes("Page 1 of 3"));
    assert.ok(text.includes("Page 3 of 3"));
    assert.ok(text.includes("Exampledrug15"));
    assert.ok(text.includes("Prescriptions, continued"));
    assert.equal(text.includes("ZIP:"), false);
  });

  it("keeps the print-page privacy note and does not add the TPMO disclaimer there", () => {
    const source = readFileSync(new URL("../../components/tools/client-worksheet-print.tsx", import.meta.url), "utf8");
    const email = readFileSync(new URL("./worksheet-email.ts", import.meta.url), "utf8");
    const sheet = readFileSync(new URL("./worksheet-sheet.ts", import.meta.url), "utf8");
    assert.ok(sheet.includes(PRINT_RETENTION));
    assert.ok(source.includes("worksheetFooter"));
    assert.ok(source.includes("WORKSHEET_SEND_DIALOG_TEXT"));
    assert.ok(email.includes("a licensed insurance agent, at"));
    assert.equal(source.includes("Guardian Benefits Group"), false);
    assert.equal(source.includes("automated"), false);
    assert.ok(source.includes("Send to agent"));
    assert.ok(source.includes("Before you send"));
    assert.equal(source.includes(">Before you send:</strong>"), false);
    assert.equal(source.includes("PoweredBy"), false);
    assert.equal(source.includes("Nothing you typed was sent to or stored by the site."), false);
    assert.ok(source.includes('name="fmt_hp"'));
    assert.equal(source.includes(TPMO_DISCLAIMER), false);
    assert.equal(source.includes("mailto:"), false);
  });
});
