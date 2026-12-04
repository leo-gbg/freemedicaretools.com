/**
 * Client Medicare consult worksheet.
 * Field keys are the sessionStorage shape and the print view.
 *
 * Answers stay in this browser tab (sessionStorage). They are not posted to a
 * server, written to a URL, or placed in the consult email. MBI and Medicaid ID
 * are collected only for the person's own printout. Never log them.
 */

export const CLIENT_WORKSHEET_STORAGE_KEY = "fmt-client-worksheet-v2";
/** Previous shape (single full name, no benefit identifiers). Read once so an open tab is not wiped. */
export const LEGACY_WORKSHEET_STORAGE_KEY = "fmt-client-worksheet-v1";

export type WorksheetPrescription = {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  genericsOk: boolean;
};

export type WorksheetProvider = {
  id: string;
  name: string;
  practice: string;
  specialistType: string;
  address: string;
  mustKeep: boolean | null;
};

export type ClientWorksheet = {
  /** CRM: contact */
  firstName: string;
  lastName: string;
  preferredName: string;
  phone: string;
  email: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  zip: string;
  dateOfBirth: string;
  /** Plan-affecting context */
  county: string;
  partAEffective: string;
  partBEffective: string;
  currentCoverage: string;
  otherCoverageNotes: string;
  preferredPharmacy: string;
  hasMedicare: boolean | null;
  hasMedicaid: boolean | null;
  hasVaBenefits: boolean | null;
  /** Shown and saved only when hasMedicare is yes. */
  mbi: string;
  /** Shown and saved only when hasMedicaid is yes. */
  medicaidId: string;
  /** Shown and saved only when Medicare or Medicaid is yes. */
  gender: string;
  hasSsi: boolean | null;
  hasMsp: boolean | null;
  hasExtraHelp: boolean | null;
  notesForAgent: string;
  prescriptions: WorksheetPrescription[];
  providers: WorksheetProvider[];
  completedAt: string;
};

/** Removed questions. Accepted only so an older saved tab can be mapped forward. */
export type LegacyWorksheetFields = {
  fullName?: string;
  dualEligibleMedicaid?: boolean | null;
};

export const GENDER_OPTIONS = ["Female", "Male"] as const;

export function newId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

export function emptyPrescription(): WorksheetPrescription {
  return {
    id: newId("rx"),
    name: "",
    dosage: "",
    frequency: "",
    genericsOk: true,
  };
}

export function emptyProvider(): WorksheetProvider {
  return {
    id: newId("dr"),
    name: "",
    practice: "",
    specialistType: "",
    address: "",
    mustKeep: null,
  };
}

export function emptyWorksheet(): ClientWorksheet {
  return {
    firstName: "",
    lastName: "",
    preferredName: "",
    phone: "",
    email: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    zip: "",
    dateOfBirth: "",
    county: "",
    partAEffective: "",
    partBEffective: "",
    currentCoverage: "",
    otherCoverageNotes: "",
    preferredPharmacy: "",
    hasMedicare: null,
    hasMedicaid: null,
    hasVaBenefits: null,
    mbi: "",
    medicaidId: "",
    gender: "",
    hasSsi: null,
    hasMsp: null,
    hasExtraHelp: null,
    notesForAgent: "",
    prescriptions: [emptyPrescription()],
    providers: [emptyProvider()],
    completedAt: "",
  };
}

export function worksheetDisplayName(data: Pick<ClientWorksheet, "firstName" | "lastName">): string {
  return [data.firstName, data.lastName]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ");
}

/** First token is the first name. The rest is the last name. */
export function splitLegalName(fullName: string): { firstName: string; lastName: string } {
  const trimmed = fullName.trim().replace(/\s+/g, " ");
  if (!trimmed) return { firstName: "", lastName: "" };
  const space = trimmed.indexOf(" ");
  if (space === -1) return { firstName: trimmed, lastName: "" };
  return {
    firstName: trimmed.slice(0, space),
    lastName: trimmed.slice(space + 1),
  };
}

/** Drop identifier fields the person has not said yes to, so they are not saved or printed. */
export function applyBenefitVisibility(data: ClientWorksheet): ClientWorksheet {
  const showMbi = data.hasMedicare === true;
  const showMedicaidId = data.hasMedicaid === true;
  const showGender = showMbi || showMedicaidId;
  return {
    ...data,
    mbi: showMbi ? data.mbi : "",
    medicaidId: showMedicaidId ? data.medicaidId : "",
    gender: showGender ? data.gender : "",
  };
}

/** Saved answers laid over a fresh worksheet, with at least one prescription and one provider row. */
export function restoreWorksheet(
  saved: (Partial<ClientWorksheet> & LegacyWorksheetFields) | null,
): ClientWorksheet {
  const base = emptyWorksheet();
  if (!saved) return base;
  const source = saved as Record<string, unknown>;
  const picked: Partial<ClientWorksheet> = {};
  for (const key of Object.keys(base) as (keyof ClientWorksheet)[]) {
    if (key === "prescriptions" || key === "providers") continue;
    if (key in source && source[key] !== undefined) {
      picked[key] = source[key] as never;
    }
  }
  const hasFirst = typeof picked.firstName === "string" && picked.firstName.trim() !== "";
  const hasLast = typeof picked.lastName === "string" && picked.lastName.trim() !== "";
  if (!hasFirst && !hasLast && typeof source.fullName === "string") {
    const split = splitLegalName(source.fullName);
    picked.firstName = split.firstName;
    picked.lastName = split.lastName;
  }
  if (
    !("hasMedicaid" in source) &&
    (source.dualEligibleMedicaid === true ||
      source.dualEligibleMedicaid === false ||
      source.dualEligibleMedicaid === null)
  ) {
    picked.hasMedicaid = source.dualEligibleMedicaid as boolean | null;
  }
  const merged = { ...base, ...picked };
  return applyBenefitVisibility({
    ...merged,
    prescriptions:
      Array.isArray(saved.prescriptions) && saved.prescriptions.length > 0
        ? saved.prescriptions.map((row) => ({ ...emptyPrescription(), ...row }))
        : base.prescriptions,
    providers:
      Array.isArray(saved.providers) && saved.providers.length > 0
        ? saved.providers.map((row) => ({ ...emptyProvider(), ...row }))
        : base.providers,
  });
}

/** True when nothing has been typed or chosen yet. The print timestamp does not count. */
export function isWorksheetBlank(data: ClientWorksheet): boolean {
  const { prescriptions, providers, completedAt: _completedAt, ...fields } = data;
  void _completedAt;
  const fieldsBlank = Object.values(fields).every((value) =>
    typeof value === "string" ? value.trim() === "" : value === null,
  );
  const rxBlank = prescriptions.every(
    (row) => !row.name.trim() && !row.dosage.trim() && !row.frequency.trim(),
  );
  const providersBlank = providers.every(
    (row) =>
      !row.name.trim() &&
      !row.practice.trim() &&
      !row.specialistType.trim() &&
      !row.address.trim() &&
      row.mustKeep === null,
  );
  return fieldsBlank && rxBlank && providersBlank;
}

export const CURRENT_COVERAGE_OPTIONS = [
  "Not on Medicare yet",
  "Original Medicare only",
  "Original Medicare + Medigap",
  "Medicare Advantage (Part C)",
  "Employer / retiree coverage",
  "COBRA",
  "Medicaid / dual eligible",
  "VA / TriCare",
  "Other / not sure",
] as const;

/**
 * Local plain-text summary for a printout the person keeps.
 * Do not place this string in a mailto URL, email body, or query string.
 * Identifier lines are omitted unless that benefit was answered yes.
 */
export function worksheetToPlainText(data: ClientWorksheet): string {
  const clean = applyBenefitVisibility(data);
  const yn = (v: boolean | null) => (v === true ? "Yes" : v === false ? "No" : "—");

  const lines: string[] = [
    "MEDICARE CLIENT WORKSHEET",
    `Prepared: ${clean.completedAt || "—"}`,
    "",
    "— CONTACT —",
    `First name: ${clean.firstName.trim() || "—"}`,
    `Last name: ${clean.lastName.trim() || "—"}`,
    `Preferred name: ${clean.preferredName || "—"}`,
    `Phone: ${clean.phone || "—"}`,
    `Email: ${clean.email || "—"}`,
    `Address: ${[clean.addressLine1, clean.addressLine2].filter(Boolean).join(", ") || "—"}`,
    `City/State/ZIP: ${[clean.city, clean.state, clean.zip].filter(Boolean).join(", ") || "—"}`,
    `DOB: ${clean.dateOfBirth || "—"}`,
    `County: ${clean.county || "—"}`,
    "",
    "— YOUR BENEFITS —",
    `Part A effective: ${clean.partAEffective || "—"}`,
    `Part B effective: ${clean.partBEffective || "—"}`,
    `Current coverage: ${clean.currentCoverage || "—"}`,
    `Other coverage notes: ${clean.otherCoverageNotes || "—"}`,
    `Preferred pharmacy and address: ${clean.preferredPharmacy || "—"}`,
    `Medicare: ${yn(clean.hasMedicare)}`,
    `Medicaid: ${yn(clean.hasMedicaid)}`,
    `VA benefits: ${yn(clean.hasVaBenefits)}`,
    `SSI: ${yn(clean.hasSsi)}`,
    `Medicare Savings Program: ${yn(clean.hasMsp)}`,
    `Extra Help: ${yn(clean.hasExtraHelp)}`,
  ];

  if (clean.hasMedicare === true) {
    lines.push(`MBI: ${clean.mbi.trim() || "—"}`);
  }
  if (clean.hasMedicaid === true) {
    lines.push(`Medicaid ID: ${clean.medicaidId.trim() || "—"}`);
  }
  if (clean.hasMedicare === true || clean.hasMedicaid === true) {
    lines.push(`Gender: ${clean.gender.trim() || "—"}`);
  }

  lines.push("", "— PRESCRIPTIONS —");

  const rxs = clean.prescriptions.filter((r) => r.name.trim());
  if (!rxs.length) lines.push("(none listed)");
  for (const rx of rxs) {
    lines.push(
      `• ${rx.name} | ${rx.dosage || "dose?"} | ${rx.frequency || "freq?"} | generics OK: ${rx.genericsOk ? "Yes" : "No"}`,
    );
  }

  lines.push("", "— DOCTORS / PROVIDERS —");
  const docs = clean.providers.filter((p) => p.name.trim() || p.practice.trim());
  if (!docs.length) lines.push("(none listed)");
  for (const p of docs) {
    lines.push(
      `• ${p.name || "Provider"} | ${p.practice || "—"} | ${p.specialistType || "PCP/general"} | must keep: ${yn(p.mustKeep)}`,
    );
    if (p.address) lines.push(`  Address: ${p.address}`);
  }

  if (clean.notesForAgent.trim()) {
    lines.push("", "— NOTES FOR AGENT —", clean.notesForAgent.trim());
  }

  lines.push(
    "",
    "Local print summary only. Do not paste this into email or a web address.",
    "Do not include a Social Security number.",
  );

  return lines.join("\n");
}

/** This tab only (sessionStorage). Storage can be blocked, so failures are ignored. */
export function saveWorksheet(data: ClientWorksheet): void {
  if (typeof window === "undefined") return;
  try {
    const clean = applyBenefitVisibility(data);
    sessionStorage.setItem(CLIENT_WORKSHEET_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Storage blocked or full. The form still works; it just won't survive a reload.
  }
}

export function clearWorksheet(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(CLIENT_WORKSHEET_STORAGE_KEY);
    sessionStorage.removeItem(LEGACY_WORKSHEET_STORAGE_KEY);
  } catch {
    // Storage blocked. Nothing was saved, so there is nothing to clear.
  }
}

export function loadWorksheet(): ClientWorksheet | null {
  if (typeof window === "undefined") return null;
  try {
    const current = sessionStorage.getItem(CLIENT_WORKSHEET_STORAGE_KEY);
    if (current) return restoreWorksheet(JSON.parse(current) as Partial<ClientWorksheet>);
  } catch {
    return null;
  }
  try {
    const legacy = sessionStorage.getItem(LEGACY_WORKSHEET_STORAGE_KEY);
    if (!legacy) return null;
    return restoreWorksheet(JSON.parse(legacy) as Partial<ClientWorksheet> & LegacyWorksheetFields);
  } catch {
    return null;
  }
}
