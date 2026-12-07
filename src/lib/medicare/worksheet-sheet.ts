/**
 * Shared worksheet sheet content for the print view and the emailed PDF.
 * The print page includes MBI and Medicaid ID. The email PDF does not.
 */

import { BRAND } from "../brand";
import {
  worksheetDisplayName,
  type ClientWorksheet,
  type WorksheetPrescription,
  type WorksheetProvider,
} from "./client-worksheet";
import { WORKSHEET_EMAIL_DISCLOSURE } from "./worksheet-email";
import { worksheetLayout, worksheetTier, type WorksheetLayout, type WorksheetTier } from "./worksheet-layout";

export const WORKSHEET_BRING = [
  "Medicare card",
  "Pill bottles or label photos",
  "Current plan cards",
  "Annual Notice of Change",
] as const;

export const PRINT_RETENTION =
  "This page doesn't save what you type. If you choose Email to agent, your worksheet is emailed to Leo Adaoag; the site keeps no copy.";

export const WORKSHEET_NOT_STORED =
  "Generated because the visitor clicked Email to agent. This file is not stored on the site.";

export const WORKSHEET_IDENTIFIERS_EXCLUDED =
  "Medicare number (MBI) and Medicaid ID are not included in this email.";

export const RX_HEADERS = ["#", "Drug name", "Dosage", "How often", "Generic"] as const;
export const DOC_HEADERS = ["Doctor", "Practice / clinic", "Specialty", "City", "Keep?"] as const;

export type SheetField = { label: string; value: string; wide?: boolean };

export type YesNoQuestion = {
  label: string;
  value: boolean | null;
  fields: SheetField[];
};

export function yesNoLabel(value: boolean | null): string {
  if (value === true) return "Yes";
  if (value === false) return "No";
  return "—";
}

export function worksheetRows(data: ClientWorksheet): {
  prescriptions: WorksheetPrescription[];
  providers: WorksheetProvider[];
  genericCount: number;
  mustKeep: number;
  layout: WorksheetLayout<WorksheetPrescription, WorksheetProvider>;
} {
  const prescriptions = data.prescriptions.filter((row) => row.name.trim());
  const providers = data.providers.filter((row) => row.name.trim() || row.practice.trim());
  return {
    prescriptions,
    providers,
    genericCount: prescriptions.filter((row) => row.genericsOk).length,
    mustKeep: providers.filter((row) => row.mustKeep === true).length,
    layout: worksheetLayout(prescriptions, providers),
  };
}

export function contactFields(data: ClientWorksheet): SheetField[] {
  return [
    { label: "First name", value: data.firstName },
    { label: "Last name", value: data.lastName },
    { label: "Preferred name", value: data.preferredName },
    { label: "Phone", value: data.phone },
    { label: "Email", value: data.email },
    { label: "Date of birth", value: data.dateOfBirth },
    {
      label: "Street address",
      value: [data.addressLine1, data.addressLine2].filter(Boolean).join(", "),
    },
    { label: "County", value: data.county },
    { label: "City", value: data.city },
    { label: "State / ZIP", value: [data.state, data.zip].filter(Boolean).join(" ") },
  ];
}

export function summaryCards(
  data: ClientWorksheet,
  counts: { rxCount: number; genericCount: number; docCount: number; mustKeep: number },
): SheetField[] {
  return [
    { label: "Medicare", value: yesNoLabel(data.hasMedicare) },
    { label: "Location", value: data.zip.trim() || "—" },
    { label: "Prescriptions", value: String(counts.rxCount) },
    { label: "Must-keep doctors", value: `${counts.mustKeep} of ${counts.docCount}` },
  ];
}

export function summaryDetail(
  data: ClientWorksheet,
  label: string,
  counts: { genericCount: number },
): string {
  if (label === "Medicare") return data.otherCoverageNotes.trim();
  if (label === "Location") return [data.county, data.state].filter(Boolean).join(", ");
  if (label === "Prescriptions") return `${counts.genericCount} generic OK`;
  if (label === "Must-keep doctors") return "See page 2";
  return "";
}

export function medicareBenefit(data: ClientWorksheet, includeIdentifiers: boolean): YesNoQuestion {
  const fields: SheetField[] = [
    { label: "Part A effective date (if yes)", value: data.partAEffective },
    { label: "Part B effective date (if yes)", value: data.partBEffective },
  ];
  if (includeIdentifiers) fields.push({ label: "MBI (if yes)", value: data.mbi });
  fields.push({ label: "Gender (if yes to Medicare or Medicaid)", value: data.gender });
  return { label: "Do you currently have Medicare?", value: data.hasMedicare, fields };
}

export function medicaidBenefit(data: ClientWorksheet, includeIdentifiers: boolean): YesNoQuestion {
  return {
    label: "Do you currently have Medicaid?",
    value: data.hasMedicaid,
    fields: includeIdentifiers ? [{ label: "Medicaid ID (if yes)", value: data.medicaidId }] : [],
  };
}

export function otherBenefits(data: ClientWorksheet): YesNoQuestion[] {
  return [
    { label: "Do you have VA benefits?", value: data.hasVaBenefits, fields: [] },
    { label: "Supplemental Security Income (SSI)?", value: data.hasSsi, fields: [] },
    { label: "Medicare Savings Program (MSP)?", value: data.hasMsp, fields: [] },
    { label: "Extra Help from Social Security?", value: data.hasExtraHelp, fields: [] },
  ];
}

export function worksheetFooter(page: 1 | 2 | 3): string {
  const made = `Made in your browser at ${BRAND.domain}. ${PRINT_RETENTION}`;
  if (page === 1) return `${made} ${WORKSHEET_EMAIL_DISCLOSURE[0]} ${WORKSHEET_EMAIL_DISCLOSURE[1]}`;
  return `Do not write a Social Security number here. A Medicare number belongs on page 1 only. ${made} ${WORKSHEET_EMAIL_DISCLOSURE[0]}`;
}

export function sheetIntro(data: ClientWorksheet): { name: string; line: string } {
  const goesBy = data.preferredName.trim();
  return {
    name: worksheetDisplayName(data) || "Name",
    line: `${goesBy ? `Goes by ${goesBy} · ` : ""}Keep this page for yourself. A consult is optional.`,
  };
}

export function continuationTier(): WorksheetTier {
  return worksheetTier(15);
}

export function genericLabel(genericsOk: boolean): "Generic OK" | "Brand only" {
  return genericsOk ? "Generic OK" : "Brand only";
}

export function keepLabel(value: boolean | null): "Must keep" | "Flexible" | "" {
  if (value === true) return "Must keep";
  if (value === false) return "Flexible";
  return "";
}
