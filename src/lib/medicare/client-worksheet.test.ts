import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyBenefitVisibility,
  CLIENT_WORKSHEET_STORAGE_KEY,
  emptyWorksheet,
  isWorksheetBlank,
  LEGACY_WORKSHEET_STORAGE_KEY,
  restoreWorksheet,
  worksheetToPlainText,
} from "./client-worksheet.ts";

const SAMPLE_MBI = "1EG4-TE5-MK72";

describe("restoreWorksheet", () => {
  it("returns a fresh worksheet when nothing was saved", () => {
    const data = restoreWorksheet(null);
    assert.equal(data.firstName, "");
    assert.equal(data.lastName, "");
    assert.equal(data.hasMedicare, null);
    assert.equal(data.mbi, "");
    assert.equal(data.prescriptions.length, 1);
    assert.equal(data.providers.length, 1);
  });

  it("keeps saved answers and fills in missing fields", () => {
    const data = restoreWorksheet({ firstName: "Jordan", lastName: "Sample", zip: "95814" });
    assert.equal(data.firstName, "Jordan");
    assert.equal(data.lastName, "Sample");
    assert.equal(data.zip, "95814");
    assert.equal(data.phone, "");
    assert.equal(data.hasVaBenefits, null);
    assert.equal(data.partAEffective, "");
  });

  it("splits a legacy full name into first and last", () => {
    const data = restoreWorksheet({ fullName: "  Mary   Ann Smith  ", zip: "95814" });
    assert.equal(data.firstName, "Mary");
    assert.equal(data.lastName, "Ann Smith");
    assert.equal(data.zip, "95814");
    assert.equal("fullName" in data, false);
  });

  it("keeps an explicit first and last name when a legacy full name is also present", () => {
    const data = restoreWorksheet({
      fullName: "Jordan Sample",
      firstName: "Jo",
      lastName: "Sample",
    });
    assert.equal(data.firstName, "Jo");
    assert.equal(data.lastName, "Sample");
  });

  it("maps a legacy Medicaid answer when the new question was not saved", () => {
    const data = restoreWorksheet({ dualEligibleMedicaid: true });
    assert.equal(data.hasMedicaid, true);
  });

  it("drops removed questions", () => {
    const data = restoreWorksheet({
      preferredHospital: "General",
      tobaccoUse: false,
      travelsOutOfState: true,
      travelMonths: "January",
      comfortableWithNetwork: true,
      providerAccess: "Any provider who accepts Medicare",
      caregiverName: "Alex",
      caregiverPhone: "(555) 555-0100",
    } as never);
    assert.equal("preferredHospital" in data, false);
    assert.equal("tobaccoUse" in data, false);
    assert.equal("caregiverName" in data, false);
    assert.equal(data.preferredPharmacy, "");
  });

  it("keeps at least one prescription and one provider row", () => {
    const data = restoreWorksheet({ prescriptions: [], providers: [] });
    assert.equal(data.prescriptions.length, 1);
    assert.equal(data.providers.length, 1);
  });

  it("keeps saved rows", () => {
    const data = restoreWorksheet({
      prescriptions: [
        { id: "rx-1", name: "Atorvastatin", dosage: "20 mg", frequency: "Daily", genericsOk: false },
      ],
    });
    assert.equal(data.prescriptions[0].name, "Atorvastatin");
    assert.equal(data.prescriptions[0].genericsOk, false);
  });

  it("drops hidden benefit identifiers", () => {
    const hidden = restoreWorksheet({
      hasMedicare: false,
      hasMedicaid: null,
      mbi: SAMPLE_MBI,
      medicaidId: "CA-123",
      gender: "Female",
    });
    assert.equal(hidden.mbi, "");
    assert.equal(hidden.medicaidId, "");
    assert.equal(hidden.gender, "");

    const medicareOnly = restoreWorksheet({
      hasMedicare: true,
      hasMedicaid: false,
      mbi: SAMPLE_MBI,
      medicaidId: "CA-123",
      gender: "Male",
    });
    assert.equal(medicareOnly.mbi, SAMPLE_MBI);
    assert.equal(medicareOnly.medicaidId, "");
    assert.equal(medicareOnly.gender, "Male");

    const medicaidOnly = restoreWorksheet({
      hasMedicare: false,
      hasMedicaid: true,
      mbi: SAMPLE_MBI,
      medicaidId: "CA-123",
      gender: "Female",
    });
    assert.equal(medicaidOnly.mbi, "");
    assert.equal(medicaidOnly.medicaidId, "CA-123");
    assert.equal(medicaidOnly.gender, "Female");
  });
});

describe("applyBenefitVisibility", () => {
  it("clears identifiers when the matching answer is not yes", () => {
    const data = applyBenefitVisibility({
      ...emptyWorksheet(),
      hasMedicare: null,
      hasMedicaid: false,
      mbi: SAMPLE_MBI,
      medicaidId: "CA-123",
      gender: "Female",
    });
    assert.equal(data.mbi, "");
    assert.equal(data.medicaidId, "");
    assert.equal(data.gender, "");
  });
});

describe("isWorksheetBlank", () => {
  it("is true for a fresh worksheet", () => {
    assert.equal(isWorksheetBlank(emptyWorksheet()), true);
  });

  it("ignores the print timestamp", () => {
    assert.equal(isWorksheetBlank({ ...emptyWorksheet(), completedAt: "Sep 24, 2026" }), true);
  });

  it("is false once a field, answer, or row has content", () => {
    assert.equal(isWorksheetBlank({ ...emptyWorksheet(), zip: "95814" }), false);
    assert.equal(isWorksheetBlank({ ...emptyWorksheet(), hasSsi: false }), false);
    const withRx = emptyWorksheet();
    withRx.prescriptions[0].name = "Metformin";
    assert.equal(isWorksheetBlank(withRx), false);
  });
});

describe("worksheetToPlainText", () => {
  it("uses the renamed benefits and leaves hidden identifiers out", () => {
    const text = worksheetToPlainText({
      ...emptyWorksheet(),
      firstName: "Jordan",
      lastName: "Sample",
      partAEffective: "2024-01-01",
      partBEffective: "2024-01-01",
      preferredPharmacy: "River City Pharmacy, 100 Main St",
      hasMedicare: false,
      hasMedicaid: false,
      hasSsi: true,
      hasMsp: false,
      hasExtraHelp: true,
      mbi: SAMPLE_MBI,
      medicaidId: "CA-123",
      gender: "Female",
    });
    assert.match(text, /First name: Jordan/);
    assert.match(text, /Last name: Sample/);
    assert.match(text, /YOUR BENEFITS/);
    assert.match(text, /Part A effective: 2024-01-01/);
    assert.match(text, /Part B effective: 2024-01-01/);
    assert.match(text, /Preferred pharmacy and address: River City Pharmacy, 100 Main St/);
    assert.match(text, /SSI: Yes/);
    assert.match(text, /Medicare Savings Program: No/);
    assert.match(text, /Extra Help: Yes/);
    assert.equal(text.includes(SAMPLE_MBI), false);
    assert.equal(text.includes("CA-123"), false);
    assert.equal(text.includes("Gender:"), false);
    assert.equal(text.includes("Preferred hospital"), false);
    assert.equal(text.includes("Tobacco"), false);
    assert.equal(text.includes("Caregiver"), false);
    assert.equal(text.includes("mailto:"), false);
    assert.equal(text.includes("?"), false);
  });

  it("includes identifiers only after a yes", () => {
    const text = worksheetToPlainText({
      ...emptyWorksheet(),
      hasMedicare: true,
      hasMedicaid: true,
      mbi: SAMPLE_MBI,
      medicaidId: "CA-123",
      gender: "Female",
    });
    assert.match(text, new RegExp(`MBI: ${SAMPLE_MBI}`));
    assert.match(text, /Medicaid ID: CA-123/);
    assert.match(text, /Gender: Female/);
  });
});

describe("storage keys", () => {
  it("versions the saved worksheet separately from the legacy key", () => {
    assert.equal(CLIENT_WORKSHEET_STORAGE_KEY, "fmt-client-worksheet-v2");
    assert.equal(LEGACY_WORKSHEET_STORAGE_KEY, "fmt-client-worksheet-v1");
    assert.notEqual(CLIENT_WORKSHEET_STORAGE_KEY, LEGACY_WORKSHEET_STORAGE_KEY);
  });
});
