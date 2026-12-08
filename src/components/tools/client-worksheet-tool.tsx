"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  applyBenefitVisibility,
  clearWorksheet,
  emptyPrescription,
  emptyProvider,
  emptyWorksheet,
  GENDER_OPTIONS,
  isWorksheetBlank,
  loadWorksheet,
  restoreWorksheet,
  saveWorksheet,
  type ClientWorksheet,
  type WorksheetPrescription,
  type WorksheetProvider,
} from "@/lib/medicare/client-worksheet";
import { formatPhone, hasTenDigitPhone } from "@/lib/format";
import { areaClass, btnInk, btnOutline, cardClass, fieldClass } from "@/lib/visual";

const STEPS = ["Contact", "Your Benefits", "Prescriptions", "Doctors", "Notes"] as const;

export function ClientWorksheetTool() {
  const router = useRouter();
  const [data, setData] = useState<ClientWorksheet>(() => emptyWorksheet());
  const [error, setError] = useState("");
  const [step, setStep] = useState(0);
  const [restored, setRestored] = useState(false);
  const [confirmingClear, setConfirmingClear] = useState(false);
  // Autosave waits for the restore below, so an empty first render never overwrites saved answers.
  const restoreDone = useRef(false);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const saved = loadWorksheet();
      if (saved) {
        const next = restoreWorksheet(saved);
        if (!isWorksheetBlank(next)) {
          setData(next);
          setRestored(true);
        }
      }
      restoreDone.current = true;
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!restoreDone.current) return;
    if (isWorksheetBlank(data)) clearWorksheet();
    else saveWorksheet(data);
  }, [data]);

  function clearEverything() {
    clearWorksheet();
    setData(emptyWorksheet());
    setRestored(false);
    setConfirmingClear(false);
    setError("");
    setStep(0);
  }

  function patch(partial: Partial<ClientWorksheet>) {
    setData((prev) => applyBenefitVisibility({ ...prev, ...partial }));
  }

  function updateRx(id: string, partial: Partial<WorksheetPrescription>) {
    setData((prev) => ({
      ...prev,
      prescriptions: prev.prescriptions.map((row) => (row.id === id ? { ...row, ...partial } : row)),
    }));
  }

  function updateProvider(id: string, partial: Partial<WorksheetProvider>) {
    setData((prev) => ({
      ...prev,
      providers: prev.providers.map((row) => (row.id === id ? { ...row, ...partial } : row)),
    }));
  }

  function goToPrint() {
    if (!data.firstName.trim() || !data.lastName.trim() || !hasTenDigitPhone(data.phone)) {
      setError("Add your first name, last name, and a 10-digit phone number to print the worksheet.");
      setStep(0);
      return;
    }
    setError("");
    saveWorksheet({
      ...data,
      completedAt: new Date().toLocaleString("en-US", {
        dateStyle: "long",
        timeStyle: "short",
      }),
    });
    router.push("/tools/client-worksheet/print");
  }

  const checks = [
    { label: "First name", ok: Boolean(data.firstName.trim()) },
    { label: "Last name", ok: Boolean(data.lastName.trim()) },
    { label: "Phone", ok: hasTenDigitPhone(data.phone) },
    { label: "ZIP", ok: Boolean(data.zip.trim()) },
    { label: "A prescription", ok: data.prescriptions.some((row) => row.name.trim()) },
    { label: "A doctor", ok: data.providers.some((row) => row.name.trim()) },
    { label: "Notes", ok: Boolean(data.notesForAgent.trim()) },
  ];

  return (
    <div className="grid w-full max-w-full grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0 max-w-full">
        <div className="mb-4 w-full max-w-full overflow-x-auto lg:hidden">
        <ol className="flex w-max gap-2 pb-1">
          {STEPS.map((label, index) => (
            <li key={label}>
              <button
                type="button"
                onClick={() => setStep(index)}
                className={`inline-flex min-h-12 items-center rounded-full px-3 text-sm ${
                  index === step ? "bg-[var(--brand-ink)] text-white" : "bg-white text-[var(--brand-ink-soft)]"
                }`}
              >
                {index + 1}. {label}
              </button>
            </li>
          ))}
        </ol>
        </div>

        <div className="grid min-w-0 gap-4 lg:grid-cols-[11rem_minmax(0,1fr)]">
          <ol className="hidden lg:block">
            {STEPS.map((label, index) => (
              <li key={label}>
                <button
                  type="button"
                  onClick={() => setStep(index)}
                  className={`flex min-h-12 w-full items-center gap-2 text-left text-base ${
                    index === step ? "font-medium text-[var(--brand-ink)]" : "text-[var(--brand-text-3)]"
                  }`}
                  aria-current={index === step ? "step" : undefined}
                >
                  <span
                    className={`inline-flex size-7 items-center justify-center rounded-full text-sm ${
                      index === step
                        ? "bg-[var(--brand-teal)] text-white"
                        : "bg-[var(--brand-teal-tint)] text-[var(--brand-teal-deep)]"
                    }`}
                  >
                    {index + 1}
                  </span>
                  {label}
                </button>
              </li>
            ))}
          </ol>

          <div className={`${cardClass} p-5`}>
            {step === 0 && <ContactStep data={data} patch={patch} />}
            {step === 1 && <BenefitsStep data={data} patch={patch} />}
            {step === 2 && (
              <RxStep
                data={data}
                updateRx={updateRx}
                onAdd={() =>
                  setData((prev) => ({
                    ...prev,
                    prescriptions: [...prev.prescriptions, emptyPrescription()],
                  }))
                }
                onRemove={(id) =>
                  setData((prev) => ({
                    ...prev,
                    prescriptions: prev.prescriptions.filter((row) => row.id !== id),
                  }))
                }
              />
            )}
            {step === 3 && (
              <DoctorStep
                data={data}
                updateProvider={updateProvider}
                onAdd={() =>
                  setData((prev) => ({
                    ...prev,
                    providers: [...prev.providers, emptyProvider()],
                  }))
                }
                onRemove={(id) =>
                  setData((prev) => ({
                    ...prev,
                    providers: prev.providers.filter((row) => row.id !== id),
                  }))
                }
              />
            )}
            {step === 4 && (
              <div className="space-y-3">
                <h2 className="font-[family-name:var(--font-display)] text-2xl text-[var(--brand-ink)]">
                  Notes
                </h2>
                <textarea
                  className={areaClass}
                  rows={5}
                  placeholder="Surgeries coming up, preferred language, communication needs, who should join the consult…"
                  value={data.notesForAgent}
                  onChange={(event) => patch({ notesForAgent: event.target.value })}
                />
              </div>
            )}

            {error && <p className="mt-4 text-base text-[var(--brand-red-text)]">{error}</p>}

            <div className="mt-6 flex flex-wrap gap-3">
              {step > 0 && (
                <button type="button" className={btnOutline} onClick={() => setStep((value) => value - 1)}>
                  Back
                </button>
              )}
              {step < STEPS.length - 1 ? (
                <button type="button" className={btnInk} onClick={() => setStep((value) => value + 1)}>
                  Next
                </button>
              ) : (
                <button type="button" className={btnInk} onClick={goToPrint}>
                  Print worksheet
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <aside className="space-y-4">
        <div className="rounded-[24px] bg-[var(--brand-ink)] p-5 text-white">
          <p className="text-sm font-medium tracking-[0.14em] text-[var(--brand-amber)] uppercase">
            Private by design
          </p>
          <p className="mt-2 text-base leading-relaxed text-white/85">
            Your answers stay in this browser tab. They are erased when you close the tab, or when
            you clear the worksheet. If you choose Email to agent, they&apos;re emailed once to Leo
            Adaoag, a licensed agent; the site keeps no copy. A Medicare number (MBI) or Medicaid ID,
            if you enter one, is included in that email and PDF. Do not type a Social Security number
            in the notes.
          </p>
        </div>
        <div className={`${cardClass} p-5`}>
          <p className="font-[family-name:var(--font-display)] text-xl text-[var(--brand-ink)]">
            Your printout so far
          </p>
          <ul className="mt-3 space-y-2 text-base">
            {checks.map((item) => (
              <li key={item.label} className="flex items-center justify-between gap-3">
                <span className="text-[var(--brand-ink)]">{item.label}</span>
                <span className={item.ok ? "text-[var(--brand-teal-deep)]" : "text-[var(--brand-text-3)]"}>
                  {item.ok ? "Added" : "Empty"}
                </span>
              </li>
            ))}
          </ul>
          <button type="button" className={`${btnInk} mt-4 w-full`} onClick={goToPrint}>
            Print
          </button>
          <p className="mt-3 text-sm text-[var(--brand-text-3)]">
            Email to agent on the print page emails this worksheet and a PDF to Leo Adaoag. The site keeps no copy.
          </p>
        </div>
        <div className={`${cardClass} p-5`} aria-live="polite">
          <p className="text-base leading-relaxed text-[var(--brand-ink)]">
            {restored
              ? "We brought back what you entered earlier in this tab."
              : "Your answers are kept in this tab while you work. Closing the tab erases them."}
          </p>
          <Link
            href="/privacy"
            className="mt-1 inline-flex min-h-12 items-center text-base font-medium text-[var(--brand-teal-deep)] underline underline-offset-4"
          >
            How we handle your answers
          </Link>
          {confirmingClear ? (
            <div className="mt-2 space-y-3">
              <p className="text-base font-medium text-[var(--brand-ink)]">
                Clear every answer on this worksheet?
              </p>
              <button type="button" className={`${btnInk} w-full`} onClick={clearEverything}>
                Yes, clear everything
              </button>
              <button
                type="button"
                className={`${btnOutline} w-full`}
                onClick={() => setConfirmingClear(false)}
              >
                Keep my answers
              </button>
            </div>
          ) : (
            <button
              type="button"
              className={`${btnOutline} mt-2 w-full`}
              onClick={() => setConfirmingClear(true)}
            >
              Clear worksheet
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}

function ContactStep({
  data,
  patch,
}: {
  data: ClientWorksheet;
  patch: (partial: Partial<ClientWorksheet>) => void;
}) {
  return (
    <div className="space-y-4">
      <h2 className="font-[family-name:var(--font-display)] text-2xl text-[var(--brand-ink)]">
        Name and contact
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="First name *">
          <input
            className={fieldClass}
            value={data.firstName}
            autoComplete="given-name"
            onChange={(e) => patch({ firstName: e.target.value })}
          />
        </Field>
        <Field label="Last name *">
          <input
            className={fieldClass}
            value={data.lastName}
            autoComplete="family-name"
            onChange={(e) => patch({ lastName: e.target.value })}
          />
        </Field>
        <Field label="Preferred name">
          <input className={fieldClass} value={data.preferredName} onChange={(e) => patch({ preferredName: e.target.value })} />
        </Field>
        <Field label="Phone *">
          <input
            className={fieldClass}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="(555) 555-0100"
            value={data.phone}
            onChange={(e) => patch({ phone: formatPhone(e.target.value) })}
          />
        </Field>
        <Field label="Email">
          <input className={fieldClass} type="email" value={data.email} autoComplete="email" onChange={(e) => patch({ email: e.target.value })} />
        </Field>
        <Field label="Date of birth">
          <input className={fieldClass} type="date" value={data.dateOfBirth} onChange={(e) => patch({ dateOfBirth: e.target.value })} />
        </Field>
      </div>
      <div className="grid gap-3 md:grid-cols-[minmax(0,1.7fr)_minmax(11rem,0.8fr)]">
        <Field label="Street address">
          <input className={fieldClass} value={data.addressLine1} autoComplete="address-line1" onChange={(e) => patch({ addressLine1: e.target.value })} />
        </Field>
        <Field label="Apt / suite">
          <input className={fieldClass} value={data.addressLine2} autoComplete="address-line2" onChange={(e) => patch({ addressLine2: e.target.value })} />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="City">
          <input className={fieldClass} value={data.city} autoComplete="address-level2" onChange={(e) => patch({ city: e.target.value })} />
        </Field>
        <Field label="State">
          <input className={fieldClass} value={data.state} autoComplete="address-level1" onChange={(e) => patch({ state: e.target.value })} />
        </Field>
        <Field label="ZIP *">
          <input className={fieldClass} value={data.zip} autoComplete="postal-code" onChange={(e) => patch({ zip: e.target.value })} />
        </Field>
        <Field label="County">
          <input className={fieldClass} value={data.county} onChange={(e) => patch({ county: e.target.value })} />
        </Field>
      </div>
    </div>
  );
}

function BenefitsStep({
  data,
  patch,
}: {
  data: ClientWorksheet;
  patch: (partial: Partial<ClientWorksheet>) => void;
}) {
  const showMedicare = data.hasMedicare === true;
  const showMedicaid = data.hasMedicaid === true;

  return (
    <div className="space-y-4">
      <h2 className="font-[family-name:var(--font-display)] text-2xl text-[var(--brand-ink)]">
        Your Benefits
      </h2>
      <p className="text-base text-[var(--brand-ink-soft)]">
        These questions are about Medicare, Medicaid, and VA benefits you have now. They do not pick
        a plan. For plan-specific benefits and costs, use{" "}
        <a
          href="https://www.medicare.gov/plan-compare/"
          className="font-medium text-[var(--brand-teal-deep)] underline underline-offset-4"
          rel="noopener noreferrer"
          target="_blank"
        >
          Medicare.gov’s Plan Finder
        </a>
        . A consult is optional.
      </p>
      <YesNo
        name="has-medicare"
        label="Do you currently have Medicare?"
        value={data.hasMedicare}
        onChange={(value) => patch({ hasMedicare: value })}
      />
      {showMedicare && (
        <FollowUps>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Part A effective date">
              <input
                className={fieldClass}
                type="date"
                value={data.partAEffective}
                onChange={(e) => patch({ partAEffective: e.target.value })}
              />
            </Field>
            <Field label="Part B effective date">
              <input
                className={fieldClass}
                type="date"
                value={data.partBEffective}
                onChange={(e) => patch({ partBEffective: e.target.value })}
              />
            </Field>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <Field
              label="Medicare Beneficiary Identifier (MBI)"
              hint="11 characters. Letters and numbers. Dashes are optional. Example: 1EG4-TE5-MK72"
            >
              <input
                className={fieldClass}
                value={data.mbi}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="1EG4-TE5-MK72"
                onChange={(e) => patch({ mbi: e.target.value })}
              />
            </Field>
            <GenderField value={data.gender} onChange={(gender) => patch({ gender })} />
          </div>
        </FollowUps>
      )}
      <YesNo
        name="has-medicaid"
        label="Do you currently have Medicaid?"
        value={data.hasMedicaid}
        onChange={(value) => patch({ hasMedicaid: value })}
      />
      {showMedicaid && (
        <FollowUps>
          <div className={showMedicare ? undefined : "grid gap-3 md:grid-cols-2"}>
            <Field label="Medicaid ID">
              <input
                className={fieldClass}
                value={data.medicaidId}
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => patch({ medicaidId: e.target.value })}
              />
            </Field>
            {showMedicare ? null : (
              <GenderField value={data.gender} onChange={(gender) => patch({ gender })} />
            )}
          </div>
        </FollowUps>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <YesNo
          name="has-va"
          label="Do you have VA benefits?"
          value={data.hasVaBenefits}
          onChange={(value) => patch({ hasVaBenefits: value })}
        />
        <YesNo
          name="has-ssi"
          label="Do you receive Supplemental Security Income (SSI)?"
          value={data.hasSsi}
          onChange={(value) => patch({ hasSsi: value })}
        />
        <YesNo
          name="has-msp"
          label="Are you in a Medicare Savings Program (MSP)?"
          value={data.hasMsp}
          onChange={(value) => patch({ hasMsp: value })}
        />
        <YesNo
          name="has-extra-help"
          label="Do you get Extra Help from Social Security?"
          value={data.hasExtraHelp}
          onChange={(value) => patch({ hasExtraHelp: value })}
        />
      </div>
      <Field label="Other coverage notes (employer, COBRA, spouse plan, etc.)">
        <textarea className={areaClass} rows={2} value={data.otherCoverageNotes} onChange={(e) => patch({ otherCoverageNotes: e.target.value })} />
      </Field>
    </div>
  );
}

function FollowUps({ children }: { children: React.ReactNode }) {
  return (
    <div className="ml-4 space-y-4 rounded-2xl border-l-4 border-[var(--brand-teal)] bg-[var(--brand-surface)] p-4 sm:ml-8">
      {children}
    </div>
  );
}

function GenderField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <Field label="Gender">
      <select className={fieldClass} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Select…</option>
        {GENDER_OPTIONS.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </Field>
  );
}

function RxStep({
  data,
  updateRx,
  onAdd,
  onRemove,
}: {
  data: ClientWorksheet;
  updateRx: (id: string, partial: Partial<WorksheetPrescription>) => void;
  onAdd: () => void;
  onRemove: (id: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-[var(--brand-ink)]">Prescriptions</h2>
        <button type="button" className={btnOutline} onClick={onAdd}>
          Add prescription
        </button>
      </div>
      <ul className="space-y-4">
        {data.prescriptions.map((rx, index) => (
          <li key={rx.id} className="rounded-2xl bg-[var(--brand-surface)] p-4">
            <p className="text-sm font-medium text-[var(--brand-teal-deep)]">Prescription {index + 1}</p>
            <div className="mt-3 grid gap-3">
              <Field label="Drug name">
                <input className={fieldClass} value={rx.name} onChange={(e) => updateRx(rx.id, { name: e.target.value })} />
              </Field>
              <Field label="Dosage">
                <input className={fieldClass} placeholder="e.g. 20 mg" value={rx.dosage} onChange={(e) => updateRx(rx.id, { dosage: e.target.value })} />
              </Field>
              <Field label="Frequency">
                <input className={fieldClass} placeholder="e.g. once daily" value={rx.frequency} onChange={(e) => updateRx(rx.id, { frequency: e.target.value })} />
              </Field>
            </div>
            <label className="mt-3 flex min-h-12 items-center gap-2 text-base">
              <input type="checkbox" className="size-7 accent-[var(--brand-teal)]" checked={rx.genericsOk} onChange={(e) => updateRx(rx.id, { genericsOk: e.target.checked })} />
              Generics are OK for this medication
            </label>
            {data.prescriptions.length > 1 && (
              <button type="button" className="mt-2 min-h-12 text-base text-[var(--brand-ink-soft)] underline" onClick={() => onRemove(rx.id)}>
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function DoctorStep({
  data,
  updateProvider,
  onAdd,
  onRemove,
}: {
  data: ClientWorksheet;
  updateProvider: (id: string, partial: Partial<WorksheetProvider>) => void;
  onAdd: () => void;
  onRemove: (id: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-[var(--brand-ink)]">Doctors and specialists</h2>
        <button type="button" className={btnOutline} onClick={onAdd}>
          Add provider
        </button>
      </div>
      <ul className="space-y-4">
        {data.providers.map((provider, index) => (
          <li key={provider.id} className="rounded-2xl bg-[var(--brand-surface)] p-4">
            <p className="text-sm font-medium text-[var(--brand-teal-deep)]">Provider {index + 1}</p>
            <div className="mt-3 grid gap-3">
              <Field label="Doctor / provider name">
                <input className={fieldClass} value={provider.name} onChange={(e) => updateProvider(provider.id, { name: e.target.value })} />
              </Field>
              <Field label="Practice / clinic name">
                <input className={fieldClass} value={provider.practice} onChange={(e) => updateProvider(provider.id, { practice: e.target.value })} />
              </Field>
              <Field label="Specialist type (or PCP)">
                <input className={fieldClass} placeholder="e.g. PCP, cardiology" value={provider.specialistType} onChange={(e) => updateProvider(provider.id, { specialistType: e.target.value })} />
              </Field>
              <Field label="Address / city">
                <input className={fieldClass} value={provider.address} onChange={(e) => updateProvider(provider.id, { address: e.target.value })} />
              </Field>
            </div>
            <fieldset className="mt-3">
              <legend className="text-base font-medium">Do you absolutely need to keep this provider?</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                <label className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[var(--brand-input)] bg-white px-3">
                  <input type="radio" className="size-6" name={`must-keep-${provider.id}`} checked={provider.mustKeep === true} onChange={() => updateProvider(provider.id, { mustKeep: true })} />
                  Must keep
                </label>
                <label className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[var(--brand-input)] bg-white px-3">
                  <input type="radio" className="size-6" name={`must-keep-${provider.id}`} checked={provider.mustKeep === false} onChange={() => updateProvider(provider.id, { mustKeep: false })} />
                  Flexible
                </label>
              </div>
            </fieldset>
            {data.providers.length > 1 && (
              <button type="button" className="mt-2 min-h-12 text-base text-[var(--brand-ink-soft)] underline" onClick={() => onRemove(provider.id)}>
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5 text-base">
      <span className="font-medium text-[var(--brand-ink)]">{label}</span>
      {hint ? <span className="block text-sm font-normal text-[var(--brand-text-3)]">{hint}</span> : null}
      {children}
    </label>
  );
}

function YesNo({
  name,
  label,
  value,
  onChange,
}: {
  name: string;
  label: string;
  value: boolean | null;
  onChange: (value: boolean) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-base font-medium text-[var(--brand-ink)]">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {[true, false].map((choice) => (
          <label
            key={String(choice)}
            className={`inline-flex min-h-12 items-center gap-2 rounded-xl border px-4 ${
              value === choice ? "border-[var(--brand-ink)] bg-[var(--brand-ink)] text-white" : "border-[var(--brand-input)] bg-white"
            }`}
          >
            <input
              type="radio"
              name={name}
              className="size-6"
              checked={value === choice}
              onChange={() => onChange(choice)}
            />
            {choice ? "Yes" : "No"}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
