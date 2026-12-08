/**
 * Worksheet email payload: validation, plain-text body, and recipient.
 * The production recipient is the agent mailbox. WORKSHEET_EMAIL_TO is a
 * non-production override and must stay unset on the live site.
 * Do not log return values from this module; they contain the worksheet.
 */

import { hasTenDigitPhone } from "../format";
import { BRAND } from "../brand";
import { OFFICIAL_SOURCE_SENTENCE } from "./official";
import {
  emptyPrescription,
  emptyProvider,
  emptyWorksheet,
  type ClientWorksheet,
  type WorksheetPrescription,
  type WorksheetProvider,
} from "./client-worksheet";

export const DEFAULT_AGENT_EMAIL = "agent@freemedicaretools.com";
export const WORKSHEET_EMAIL_SUBJECT = "Medicare consult worksheet";
export const WORKSHEET_PDF_FILENAME = "medicare-worksheet.pdf";

/** Closing disclaimer on the worksheet email and the matching PDF. No agency name. */
export const WORKSHEET_EMAIL_DISCLOSURE = [
  "Educational use only, not affiliated with or endorsed by the U.S. government or the federal Medicare program.",
  OFFICIAL_SOURCE_SENTENCE,
] as const;

/**
 * New sends use v3. Emails already stored under v1 or v2 stay as they were sent.
 * This check does not reopen those records.
 */
export const WORKSHEET_CONSENT_VERSION = "fmt-worksheet-consent-v3";
export const WORKSHEET_CONSENT_TEXT =
  "By clicking Send to agent, I agree that Leo Adaoag, a licensed insurance agent, may use what I share to compare Medicare plans for me and may contact me about that by phone call or email at the phone number and email I gave. Consent is not required to purchase. This is not an enrollment. Before we discuss Medicare Advantage or Part D plans, we will ask you to complete a Scope of Appointment. For official information and to compare all plans in your area, visit Medicare.gov or call 1-800-MEDICARE (TTY 1-877-486-2048).";
export const WORKSHEET_SMS_CONSENT_TEXT =
  "Text me too (optional). Leo Adaoag may text me at the number I gave about this request. Message and data rates may apply. Message frequency varies. Reply STOP to opt out, HELP for help. Consent is not required to purchase.";
export const WORKSHEET_SEND_DIALOG_TEXT =
  "Send to agent emails everything on this worksheet (your contact details, date of birth, Medicare number (MBI) or Medicaid ID if you entered one, coverage answers, prescriptions, doctors, and notes) to Leo Adaoag, a licensed insurance agent, at agent@freemedicaretools.com. It travels by regular email, with a PDF copy attached. If you'd rather not send your Medicare number by email, leave that box blank and Leo can ask for it by phone. Don't include your Social Security number or bank or card details. Sending is optional. You can call 702-627-2605 (TTY 711) instead.";

export const WorksheetEmailMessage = {
  sent: "Sent to Leo Adaoag. The site did not keep a copy. Leo may contact you by the phone or email you gave.",
  consent: "Click Send to agent to agree, or use Print / Save as PDF instead.",
  invalid: "Add your full name and a phone number, then try again.",
  tooLong: "Please shorten the worksheet and try again.",
  sensitive:
    "Please remove any Social Security number. If you typed a Medicare number in another box, move it to the Medicare number (MBI) field. Then try again.",
  rate: "Too many send attempts. Please wait a few minutes and try again.",
  unavailable:
    "We can't send email from this website right now. Nothing was sent. Use Print / Save as PDF instead.",
  failed: "We couldn't send the email. Please try again, or use Print / Save as PDF.",
  rejected: "We couldn't send that request. Refresh the page and try again.",
} as const;

export type MailEnv = Record<string, string | undefined>;

const LINE_LIMIT = {
  firstName: 80,
  lastName: 80,
  preferredName: 80,
  phone: 40,
  email: 200,
  addressLine1: 160,
  addressLine2: 160,
  city: 80,
  state: 40,
  zip: 12,
  dateOfBirth: 40,
  county: 80,
  partAEffective: 40,
  partBEffective: 40,
  gender: 40,
  completedAt: 160,
  mbi: 20,
  medicaidId: 40,
};

const NOTE_LIMIT = {
  otherCoverageNotes: 2000,
  notesForAgent: 4000,
};

const BOOLEAN_KEYS = [
  "hasMedicare",
  "hasMedicaid",
  "hasVaBenefits",
  "hasSsi",
  "hasMsp",
  "hasExtraHelp",
] as const;

const MAX_PRESCRIPTIONS = 25;
const MAX_PROVIDERS = 25;

const SSN = /\b\d{3}-\d{2}-\d{4}\b|\b\d{3}\s+\d{2}\s+\d{4}\b/;
const MBI =
  /(?:^|[^A-Z0-9])[1-9][AC-HJKMNP-RT-Y][AC-HJKMNP-RT-Y0-9]\d-?[AC-HJKMNP-RT-Y][AC-HJKMNP-RT-Y0-9]\d-?[AC-HJKMNP-RT-Y]{2}\d{2}(?=$|[^A-Z0-9])/i;

export type WorksheetParseError = "invalid" | "tooLong" | "sensitive";

export type WorksheetParseResult =
  | { ok: true; data: ClientWorksheet }
  | { ok: false; error: WorksheetParseError };

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 200;
}

/** An SSN, or a Medicare number typed outside the MBI field. Phone numbers and dates do not match. */
export function hasSensitiveNumber(value: string): boolean {
  return SSN.test(value) || MBI.test(value.toUpperCase());
}

function hasSocialSecurityNumber(value: string): boolean {
  return SSN.test(value);
}

export function isHoneypot(payload: unknown): boolean {
  if (!payload || typeof payload !== "object") return false;
  const value = (payload as { fmt_hp?: unknown }).fmt_hp;
  if (typeof value === "string") return value.trim() !== "";
  return value != null;
}

export function parseWorksheet(input: unknown): WorksheetParseResult {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "invalid" };
  }
  const raw = input as Record<string, unknown>;
  const data = emptyWorksheet();

  for (const key of Object.keys(LINE_LIMIT) as (keyof typeof LINE_LIMIT)[]) {
    const parsed = readText(raw[key], LINE_LIMIT[key], true, key === "mbi" || key === "medicaidId");
    if (!parsed.ok) return parsed;
    data[key] = parsed.value;
  }
  for (const key of Object.keys(NOTE_LIMIT) as (keyof typeof NOTE_LIMIT)[]) {
    const parsed = readText(raw[key], NOTE_LIMIT[key], false);
    if (!parsed.ok) return parsed;
    data[key] = parsed.value;
  }
  for (const key of BOOLEAN_KEYS) {
    const parsed = readBoolean(raw[key]);
    if (!parsed.ok) return { ok: false, error: "invalid" };
    data[key] = parsed.value;
  }

  if (data.email && !isEmail(data.email)) return { ok: false, error: "invalid" };
  if (!data.firstName || !data.lastName || !hasTenDigitPhone(data.phone)) {
    return { ok: false, error: "invalid" };
  }

  const prescriptions = readPrescriptions(raw.prescriptions);
  if (!prescriptions.ok) return prescriptions;
  const providers = readProviders(raw.providers);
  if (!providers.ok) return providers;
  data.prescriptions = prescriptions.rows.length > 0 ? prescriptions.rows : [emptyPrescription()];
  data.providers = providers.rows.length > 0 ? providers.rows : [emptyProvider()];
  return { ok: true, data };
}

export function worksheetSummaryLines(data: ClientWorksheet): string[] {
  const rxs = data.prescriptions.filter(rxHasContent);
  const docs = data.providers.filter(providerHasContent);
  const lines = [
    `Prepared: ${show(data.completedAt)}`,
    "",
    "CONTACT",
    `First name: ${show(data.firstName)}`,
    `Last name: ${show(data.lastName)}`,
    `Preferred name: ${show(data.preferredName)}`,
    `Phone: ${show(data.phone)}`,
    `Email: ${show(data.email)}`,
    `Street address: ${show(data.addressLine1)}`,
    `Apt / suite: ${show(data.addressLine2)}`,
    `City: ${show(data.city)}`,
    `State: ${show(data.state)}`,
    `ZIP: ${show(data.zip)}`,
    `County: ${show(data.county)}`,
    `Date of birth: ${show(data.dateOfBirth)}`,
    `Part A effective date: ${show(data.partAEffective)}`,
    `Part B effective date: ${show(data.partBEffective)}`,
    `Medicare number (MBI): ${show(data.mbi)}`,
    `Medicaid ID: ${show(data.medicaidId)}`,
    "",
    "YOUR BENEFITS",
    `Medicare: ${yesNo(data.hasMedicare)}`,
    `Medicaid: ${yesNo(data.hasMedicaid)}`,
    `VA benefits: ${yesNo(data.hasVaBenefits)}`,
    `SSI: ${yesNo(data.hasSsi)}`,
    `Medicare Savings Program: ${yesNo(data.hasMsp)}`,
    `Extra Help: ${yesNo(data.hasExtraHelp)}`,
    `Gender: ${show(data.gender)}`,
    `Other coverage notes: ${show(data.otherCoverageNotes)}`,
    "",
    "PRESCRIPTIONS",
  ];
  if (rxs.length === 0) lines.push("Not provided");
  rxs.forEach((row, index) => {
    lines.push(
      `${index + 1}. ${show(row.name)} | ${show(row.dosage)} | ${show(row.frequency)} | ${row.genericsOk ? "Generic OK" : "Brand only"}`,
    );
  });
  lines.push("", "DOCTORS AND SPECIALISTS");
  if (docs.length === 0) lines.push("Not provided");
  for (const row of docs) {
    lines.push(
      `${show(row.name)} | ${show(row.practice)} | ${show(row.specialistType)} | ${show(row.address)} | ${keepLabel(row.mustKeep)}`,
    );
  }
  lines.push("", "NOTES", show(data.notesForAgent));
  return lines;
}

export function hasWorksheetConsent(payload: object): boolean {
  const record = payload as { consent?: unknown; consentVersion?: unknown };
  return record.consent === true && record.consentVersion === WORKSHEET_CONSENT_VERSION;
}

/** Optional text opt-in. Only a boolean true counts. */
export function hasWorksheetSmsConsent(payload: object): boolean {
  return (payload as { smsConsent?: unknown }).smsConsent === true;
}

/** Server receipt time, ISO-8601 UTC. The label line is the consent record. */
export function consentRecordLines(consentAt: string, smsConsent: boolean): string[] {
  const lines = [
    `Consent: ${WORKSHEET_CONSENT_VERSION}, given when the visitor clicked Send to agent; request received at ${consentAt}.`,
    `Consent text: "${WORKSHEET_CONSENT_TEXT}" Email and phone are not verified.`,
  ];
  if (smsConsent) {
    lines.push(
      `Text consent: ${WORKSHEET_CONSENT_VERSION} optional checkbox checked.`,
      `Text consent text: "${WORKSHEET_SMS_CONSENT_TEXT}"`,
    );
  } else {
    lines.push("Text consent: not given.");
  }
  lines.push(
    "This worksheet is not a Scope of Appointment. Complete an SOA before discussing specific Medicare Advantage or Part D plans.",
  );
  return lines;
}

export function worksheetEmailText(
  data: ClientWorksheet,
  env: MailEnv,
  consentAt: string,
  smsConsent = false,
): string {
  const lines = [...consentRecordLines(consentAt, smsConsent), ""];
  if ((env.WORKSHEET_EMAIL_TO ?? "").trim() && previewOverrideAllowed(env)) {
    lines.push(
      "Test delivery. This message was sent to the test inbox configured for this environment, not the production agent address.",
      "",
    );
  }
  lines.push(
    "MEDICARE CLIENT WORKSHEET",
    "",
    "The worksheet is included below and in the attached PDF.",
    `${BRAND.domain} does not store the worksheet or the PDF.`,
    "Do not include a Social Security number.",
    "",
    ...worksheetSummaryLines(data),
    "",
    ...WORKSHEET_EMAIL_DISCLOSURE,
  );
  return lines.join("\n");
}

export class MailConfigError extends Error {
  constructor() {
    super("mail_config");
    this.name = "MailConfigError";
  }
}

/** WORKSHEET_EMAIL_TO is set on a production process without the preview flag. */
export class RecipientOverrideError extends Error {
  constructor() {
    super("recipient_override_blocked");
    this.name = "RecipientOverrideError";
  }
}

/**
 * A personal or preview inbox is allowed only outside production, or when
 * WORKSHEET_EMAIL_PREVIEW=true is set on purpose. Production with
 * WORKSHEET_EMAIL_TO and no flag is refused, not silently redirected.
 */
export function previewOverrideAllowed(env: MailEnv): boolean {
  const override = (env.WORKSHEET_EMAIL_TO ?? "").trim();
  if (!override) return true;
  if (env.NODE_ENV !== "production") return true;
  return env.WORKSHEET_EMAIL_PREVIEW === "true";
}

export function smtpConfigured(env: MailEnv): boolean {
  return Boolean(env.SMTP_HOST?.trim() && env.SMTP_USER?.trim() && env.SMTP_PASSWORD);
}

/** Production default is the agent mailbox. WORKSHEET_EMAIL_TO is refused in production unless the preview flag is set. */
export function agentRecipient(env: MailEnv): string {
  const override = (env.WORKSHEET_EMAIL_TO ?? "").trim();
  if (override && !previewOverrideAllowed(env)) throw new RecipientOverrideError();
  const chosen = override || (env.WORKSHEET_AGENT_EMAIL ?? "").trim() || DEFAULT_AGENT_EMAIL;
  if (!isEmail(chosen)) throw new MailConfigError();
  return chosen;
}

export function agentFrom(env: MailEnv): string {
  const chosen = (env.WORKSHEET_EMAIL_FROM ?? "").trim() || (env.SMTP_USER ?? "").trim() || DEFAULT_AGENT_EMAIL;
  if (!isEmail(chosen)) throw new MailConfigError();
  return chosen;
}

function show(value: string): string {
  return value.trim() || "Not provided";
}

function yesNo(value: boolean | null): string {
  if (value === true) return "Yes";
  if (value === false) return "No";
  return "Not answered";
}

function keepLabel(value: boolean | null): string {
  if (value === true) return "Must keep";
  if (value === false) return "Flexible";
  return "Not answered";
}

function rxHasContent(row: WorksheetPrescription): boolean {
  return Boolean(row.name.trim() || row.dosage.trim() || row.frequency.trim());
}

function providerHasContent(row: WorksheetProvider): boolean {
  return Boolean(
    row.name.trim() || row.practice.trim() || row.specialistType.trim() || row.address.trim() || row.mustKeep !== null,
  );
}

function cleanText(value: string, singleLine: boolean): string {
  const normalized = value.replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  const collapsed = singleLine ? normalized.replace(/\s+/g, " ") : normalized;
  return collapsed.trim();
}

function readText(
  value: unknown,
  max: number,
  singleLine: boolean,
  allowMedicareNumber = false,
): { ok: true; value: string } | { ok: false; error: WorksheetParseError } {
  if (value == null || value === "") return { ok: true, value: "" };
  if (typeof value !== "string") return { ok: false, error: "invalid" };
  const cleaned = cleanText(value, singleLine);
  if (cleaned.length > max) return { ok: false, error: "tooLong" };
  const blocked = allowMedicareNumber ? hasSocialSecurityNumber(cleaned) : hasSensitiveNumber(cleaned);
  if (blocked) return { ok: false, error: "sensitive" };
  return { ok: true, value: cleaned };
}

function readBoolean(value: unknown): { ok: true; value: boolean | null } | { ok: false } {
  if (value == null || value === "") return { ok: true, value: null };
  if (value === true || value === false) return { ok: true, value };
  return { ok: false };
}

function readPrescriptions(
  value: unknown,
): { ok: true; rows: WorksheetPrescription[] } | { ok: false; error: WorksheetParseError } {
  if (value == null) return { ok: true, rows: [] };
  if (!Array.isArray(value)) return { ok: false, error: "invalid" };
  if (value.length > MAX_PRESCRIPTIONS) return { ok: false, error: "tooLong" };
  const rows: WorksheetPrescription[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return { ok: false, error: "invalid" };
    const row = item as Record<string, unknown>;
    const name = readText(row.name, 160, true);
    const dosage = readText(row.dosage, 80, true);
    const frequency = readText(row.frequency, 80, true);
    if (!name.ok) return name;
    if (!dosage.ok) return dosage;
    if (!frequency.ok) return frequency;
    rows.push({
      id: typeof row.id === "string" ? cleanText(row.id, true).slice(0, 40) : "rx",
      name: name.value,
      dosage: dosage.value,
      frequency: frequency.value,
      genericsOk: row.genericsOk === true,
    });
  }
  return { ok: true, rows };
}

function readProviders(
  value: unknown,
): { ok: true; rows: WorksheetProvider[] } | { ok: false; error: WorksheetParseError } {
  if (value == null) return { ok: true, rows: [] };
  if (!Array.isArray(value)) return { ok: false, error: "invalid" };
  if (value.length > MAX_PROVIDERS) return { ok: false, error: "tooLong" };
  const rows: WorksheetProvider[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return { ok: false, error: "invalid" };
    const row = item as Record<string, unknown>;
    const name = readText(row.name, 160, true);
    const practice = readText(row.practice, 160, true);
    const specialistType = readText(row.specialistType, 80, true);
    const address = readText(row.address, 160, true);
    if (!name.ok) return name;
    if (!practice.ok) return practice;
    if (!specialistType.ok) return specialistType;
    if (!address.ok) return address;
    const mustKeep = readBoolean(row.mustKeep);
    if (!mustKeep.ok) return { ok: false, error: "invalid" };
    rows.push({
      id: typeof row.id === "string" ? cleanText(row.id, true).slice(0, 40) : "dr",
      name: name.value,
      practice: practice.value,
      specialistType: specialistType.value,
      address: address.value,
      mustKeep: mustKeep.value,
    });
  }
  return { ok: true, rows };
}
