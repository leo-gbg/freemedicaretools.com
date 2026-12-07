"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PoweredBy } from "@/components/powered-by";
import { Wordmark } from "@/components/wordmark";
import { buttonVariants } from "@/components/ui/button";
import { OfficialSourceNote } from "@/components/official-source";
import { BRAND } from "@/lib/brand";
import { OFFICIAL_SOURCE_SENTENCE } from "@/lib/medicare/official";
import {
  loadWorksheet,
  worksheetDisplayName,
  type ClientWorksheet,
  type WorksheetPrescription,
  type WorksheetProvider,
} from "@/lib/medicare/client-worksheet";
import { WORKSHEET_CONSENT_TEXT, WORKSHEET_CONSENT_VERSION } from "@/lib/medicare/worksheet-email";
import { worksheetLayout, worksheetTier, type WorksheetTier } from "@/lib/medicare/worksheet-layout";
import { cn } from "@/lib/utils";

const BRING = ["Medicare card", "Pill bottles or label photos", "Current plan cards", "Annual Notice of Change"];
const PRINT_RETENTION =
  "This page doesn't save what you type. If you choose Email to agent, your worksheet is emailed to Leo Adaoag; the site keeps no copy.";

export function ClientWorksheetPrintDocument() {
  const [data, setData] = useState<ClientWorksheet | null>(null);
  const [ready, setReady] = useState(false);
  const [emailState, setEmailState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [emailMessage, setEmailMessage] = useState("");
  const [consentChecked, setConsentChecked] = useState(false);
  const sendingRef = useRef(false);
  const honeypotRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setData(loadWorksheet());
      setReady(true);
    });
    document.body.classList.add("client-worksheet-print-page");
    return () => {
      cancelled = true;
      document.body.classList.remove("client-worksheet-print-page");
    };
  }, []);

  async function emailToAgent() {
    if (!data || !consentChecked || sendingRef.current || emailState === "sent") return;
    sendingRef.current = true;
    setEmailState("sending");
    setEmailMessage("");
    try {
      const response = await fetch("/api/worksheet-email", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          worksheet: data,
          fmt_hp: honeypotRef.current?.value ?? "",
          consent: true,
          consentVersion: WORKSHEET_CONSENT_VERSION,
        }),
      });
      let payload: { ok?: boolean; message?: string } | null = null;
      try {
        payload = (await response.json()) as { ok?: boolean; message?: string };
      } catch {
        payload = null;
      }
      const message = typeof payload?.message === "string" ? payload.message.slice(0, 300) : "";
      if (!response.ok || !payload?.ok) {
        sendingRef.current = false;
        setEmailState("error");
        setEmailMessage(message || "We couldn't send the email. Please try again, or use Print / Save as PDF.");
        return;
      }
      setEmailState("sent");
      setEmailMessage(
        message ||
          "Sent to Leo Adaoag at Guardian Benefits Group. The site did not keep a copy. Leo may contact you by the phone or email you gave.",
      );
    } catch {
      sendingRef.current = false;
      setEmailState("error");
      setEmailMessage("We couldn't send the email. Please try again, or use Print / Save as PDF.");
    }
  }

  if (!ready) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-base text-[var(--brand-ink-soft)]">
        Loading worksheet…
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <p className="text-[var(--brand-ink)]">No worksheet found in this browser session.</p>
        <Link href="/tools/client-worksheet" className="mt-4 inline-flex min-h-12 items-center text-[var(--brand-teal-deep)]">
          ← Fill out the worksheet
        </Link>
      </div>
    );
  }

  const rxs = data.prescriptions.filter((row) => row.name.trim());
  const docs = data.providers.filter((row) => row.name.trim() || row.practice.trim());
  const genericCount = rxs.filter((row) => row.genericsOk).length;
  const mustKeep = docs.filter((row) => row.mustKeep === true).length;
  const prepared = data.completedAt || "—";
  const layout = worksheetLayout(rxs, docs);

  return (
    <div className="client-worksheet-print-root bg-[#e7eeeb] px-4 py-6 print:bg-white print:p-0">
      <div className="no-print mx-auto mb-6 flex max-w-[8.5in] flex-wrap items-center justify-between gap-3">
        <Link href="/tools/client-worksheet" className="inline-flex min-h-12 items-center text-[var(--brand-teal-deep)]">
          ← Edit worksheet
        </Link>
        <div className="flex max-w-xl flex-col items-stretch gap-3 sm:items-end">
          <p className="text-left text-sm leading-relaxed text-[var(--brand-ink-soft)]">
            <strong className="text-[var(--brand-ink)]">Before you send:</strong> Email to agent sends
            everything on this worksheet (your contact details, date of birth, coverage answers,
            prescriptions, doctors, and notes) to Leo Adaoag, a licensed insurance agent with Guardian
            Benefits Group, at agent@freemedicaretools.com. It travels by regular email, with a PDF copy
            attached. Don&apos;t include your Social Security number, Medicare number, or bank or card
            details. Sending is optional. You can call{" "}
            <a href="tel:+17026272605" className="font-medium text-[var(--brand-teal-deep)] underline underline-offset-4">
              702-627-2605
            </a>{" "}
            (TTY 711) instead. Leo calls and texts personally, never with automated calls or texts.{" "}
            <Link
              href="/privacy"
              className="inline-flex min-h-12 items-center font-medium text-[var(--brand-teal-deep)] underline underline-offset-4"
            >
              Privacy
            </Link>
          </p>
          <label className="flex items-start gap-3 text-left text-sm leading-relaxed text-[var(--brand-ink)]">
            <input
              type="checkbox"
              className="mt-1 size-6 shrink-0 accent-[var(--brand-teal)]"
              checked={consentChecked}
              onChange={(event) => setConsentChecked(event.target.checked)}
            />
            <span>{WORKSHEET_CONSENT_TEXT}</span>
          </label>
          <input
            ref={honeypotRef}
            type="text"
            name="fmt_hp"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            defaultValue=""
            className="pointer-events-none absolute -left-[9999px] h-px w-px opacity-0"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className={cn(buttonVariants({ size: "lg" }), "bg-[var(--brand-ink)] text-white hover:bg-[#163544]")}
            >
              Print / Save as PDF
            </button>
            <button
              type="button"
              onClick={emailToAgent}
              disabled={!consentChecked || emailState === "sending" || emailState === "sent"}
              className={cn(
                buttonVariants({ size: "lg", variant: "outline" }),
                "disabled:cursor-not-allowed disabled:opacity-60",
              )}
            >
              {emailState === "sending" ? "Sending…" : "Email to agent"}
            </button>
          </div>
          <OfficialSourceNote className="sm:text-right" />
          {emailMessage ? (
            <p
              role="status"
              className={cn(
                "text-sm sm:text-right",
                emailState === "error" ? "text-[var(--brand-red-text)]" : "text-[var(--brand-teal-deep)]",
              )}
            >
              {emailMessage}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mx-auto flex w-[8.5in] flex-col gap-8 print:gap-0">
        <PageOne
          data={data}
          prepared={prepared}
          pageCount={layout.pageCount}
          rxCount={rxs.length}
          genericCount={genericCount}
          docCount={docs.length}
          mustKeep={mustKeep}
        />
        <PageTwo
          data={data}
          prepared={prepared}
          pageCount={layout.pageCount}
          tier={layout.tier}
          rxs={layout.pageTwoRx}
          docs={layout.pageTwoDocs}
          rxTotal={rxs.length}
          docTotal={docs.length}
          genericCount={genericCount}
          mustKeep={mustKeep}
        />
        {layout.pageCount === 3 && (
          <PageThree
            prepared={prepared}
            rxs={layout.overflowRx}
            docs={layout.overflowDocs}
            rxOffset={layout.pageTwoRx.length}
          />
        )}
      </div>
    </div>
  );
}

function PageOne({
  data,
  prepared,
  pageCount,
  rxCount,
  genericCount,
  docCount,
  mustKeep,
}: {
  data: ClientWorksheet;
  prepared: string;
  pageCount: number;
  rxCount: number;
  genericCount: number;
  docCount: number;
  mustKeep: number;
}) {
  const goesBy = data.preferredName.trim();
  return (
    <article className={sheetClass}>
      <SheetHeader prepared={prepared} page={1} pageCount={pageCount} />
      <h1 className="mt-2 font-[family-name:var(--font-display)] text-[1.7rem] leading-tight">
        {worksheetDisplayName(data) || "Name"}
      </h1>
      <p className="mt-1 text-[13px] text-[var(--brand-ink-soft)]">
        {goesBy ? `Goes by ${goesBy} · ` : ""}
        Keep this page for yourself. A consult is optional.
      </p>

      <div className="mt-2 grid grid-cols-4 gap-2">
        <Summary
          label="Medicare"
          value={data.hasMedicare === true ? "Yes" : data.hasMedicare === false ? "No" : "—"}
          detail={data.otherCoverageNotes}
        />
        <Summary
          label="Location"
          value={data.zip || "—"}
          detail={[data.county, data.state].filter(Boolean).join(", ")}
        />
        <Summary label="Prescriptions" value={String(rxCount)} detail={`${genericCount} generic OK`} />
        <Summary label="Must-keep doctors" value={`${mustKeep} of ${docCount}`} detail="See page 2" />
      </div>

      <Section n={1} title="Name & contact">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-0.5 text-[13px]">
          <Field label="First name" value={data.firstName} />
          <Field label="Last name" value={data.lastName} />
          <Field label="Preferred name" value={data.preferredName} />
          <Field label="Phone" value={data.phone} />
          <Field label="Email" value={data.email} />
          <Field label="Date of birth" value={data.dateOfBirth} />
          <Field label="Street address" value={[data.addressLine1, data.addressLine2].filter(Boolean).join(", ")} />
          <Field label="County" value={data.county} />
          <Field label="City" value={data.city} />
          <Field label="State / ZIP" value={[data.state, data.zip].filter(Boolean).join(" ")} />
        </dl>
      </Section>

      <Section n={2} title="Your benefits" note="For your records">
        <div className="space-y-1.5">
          <PaperQuestion label="Do you currently have Medicare?" value={data.hasMedicare}>
            <div className="grid grid-cols-2 gap-x-6 gap-y-0.5">
              <Field label="Part A effective date (if yes)" value={data.partAEffective} />
              <Field label="Part B effective date (if yes)" value={data.partBEffective} />
              <Field label="MBI (if yes)" value={data.mbi} />
              <Field label="Gender (if yes to Medicare or Medicaid)" value={data.gender} />
            </div>
          </PaperQuestion>
          <PaperQuestion label="Do you currently have Medicaid?" value={data.hasMedicaid}>
            <Field label="Medicaid ID (if yes)" value={data.medicaidId} />
          </PaperQuestion>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1 pt-1">
            <PaperQuestion label="Do you have VA benefits?" value={data.hasVaBenefits} />
            <PaperQuestion label="Supplemental Security Income (SSI)?" value={data.hasSsi} />
            <PaperQuestion label="Medicare Savings Program (MSP)?" value={data.hasMsp} />
            <PaperQuestion label="Extra Help from Social Security?" value={data.hasExtraHelp} />
          </div>
          <Field label="Coverage notes" value={data.otherCoverageNotes} wide />
        </div>
      </Section>

      <div className="mt-2 shrink-0 border-t border-[var(--brand-ink)] pt-1.5">
        <div className="grid grid-cols-2 gap-4">
          <section>
            <h3 className="text-[11px] font-medium tracking-[0.12em] text-[var(--brand-ink)] uppercase">
              If you request a consult, bring
            </h3>
            <ul className="mt-2 space-y-1.5 text-[13px]">
              {BRING.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="inline-block size-3.5 rounded-[3px] border border-[var(--brand-ink)]" />
                  {item}
                </li>
              ))}
            </ul>
          </section>
          <ConsultBox />
        </div>
      </div>

      <footer className="mt-2 shrink-0 border-t border-[var(--brand-line)] pt-1.5 text-[10px] leading-snug text-[var(--brand-text-3)]">
        Made in your browser at {BRAND.domain}. {PRINT_RETENTION}
        Educational use only, not affiliated with or endorsed by the U.S. government or the federal Medicare program.{" "}
        {OFFICIAL_SOURCE_SENTENCE}
      </footer>
    </article>
  );
}

function PageTwo({
  data,
  prepared,
  pageCount,
  tier,
  rxs,
  docs,
  rxTotal,
  docTotal,
  genericCount,
  mustKeep,
}: {
  data: ClientWorksheet;
  prepared: string;
  pageCount: number;
  tier: WorksheetTier;
  rxs: WorksheetPrescription[];
  docs: WorksheetProvider[];
  rxTotal: number;
  docTotal: number;
  genericCount: number;
  mustKeep: number;
}) {
  const continued = pageCount === 3 ? " · more on page 3" : "";

  return (
    <article className={sheetClass}>
      <SheetHeader prepared={prepared} page={2} pageCount={pageCount} />

      <section className="mt-2 shrink-0">
        <SectionHeading
          n={3}
          title="Prescriptions"
          meta={`${rxTotal} medication${rxTotal === 1 ? "" : "s"} · ${genericCount} generic OK${rxTotal > rxs.length ? continued : ""}`}
        />
        <RxTable rows={rxs} tier={tier} blank={tier.blankRxRow || rxs.length === 0} />
      </section>

      <section className="mt-3 shrink-0">
        <SectionHeading
          n={4}
          title="Doctors & specialists"
          meta={`${docTotal} provider${docTotal === 1 ? "" : "s"} · ${mustKeep} must keep${docTotal > docs.length ? continued : ""}`}
        />
        <DocTable rows={docs} tier={tier} blank={tier.blankDocRow || docs.length === 0} />
      </section>

      <section className="mt-3 shrink-0">
        <SectionHeading n={5} title="Notes" />
        <p className="mt-1 max-h-[0.95in] overflow-hidden text-[13px] leading-snug whitespace-pre-wrap">
          {data.notesForAgent.trim() || " "}
        </p>
        {tier.noteLine && <div className="mt-4 border-b border-[var(--brand-line)]" />}
      </section>

      <footer className="mt-auto shrink-0 border-t border-[var(--brand-line)] pt-2 text-[10px] leading-snug text-[var(--brand-text-3)]">
        Do not write a Social Security number here. A Medicare number belongs on page 1 only. Made in
        your browser at {BRAND.domain}. {PRINT_RETENTION} Educational use only, not affiliated with
        or endorsed by the U.S. government or the federal Medicare program.
      </footer>
    </article>
  );
}

function PageThree({
  prepared,
  rxs,
  docs,
  rxOffset,
}: {
  prepared: string;
  rxs: WorksheetPrescription[];
  docs: WorksheetProvider[];
  rxOffset: number;
}) {
  // Same tight spacing as a full page 2, without shrinking further.
  const tier = worksheetTierForContinuation;
  return (
    <article className={sheetClass}>
      <SheetHeader prepared={prepared} page={3} pageCount={3} />
      <p className="mt-3 text-[13px] font-medium tracking-[0.12em] text-[var(--brand-ink-soft)] uppercase">
        Page 3 · continued
      </p>

      {rxs.length > 0 && (
        <section className="mt-3 shrink-0">
          <SectionHeading n={3} title="Prescriptions, continued" />
          <RxTable rows={rxs} tier={tier} startAt={rxOffset} blank={false} />
        </section>
      )}

      {docs.length > 0 && (
        <section className="mt-4 shrink-0">
          <SectionHeading n={4} title="Doctors & specialists, continued" />
          <DocTable rows={docs} tier={tier} blank={false} />
        </section>
      )}

      <footer className="mt-auto shrink-0 border-t border-[var(--brand-line)] pt-2 text-[10px] leading-snug text-[var(--brand-text-3)]">
        Do not write a Social Security number here. A Medicare number belongs on page 1 only. Made in
        your browser at {BRAND.domain}. {PRINT_RETENTION} Educational use only, not affiliated with
        or endorsed by the U.S. government or the federal Medicare program.
      </footer>
    </article>
  );
}

const sheetClass =
  "worksheet-sheet flex h-[11in] w-[8.5in] flex-col overflow-hidden bg-white px-[0.48in] py-[0.32in] text-[var(--brand-ink)] shadow-[0_12px_40px_-24px_rgba(12,36,48,0.45)] print:shadow-none";

const worksheetTierForContinuation = worksheetTier(15);

const RX_COLS = "grid-cols-[1.75rem_1.4fr_0.7fr_0.9fr_0.8fr]";
const DOC_COLS = "grid-cols-[1.2fr_1.1fr_0.8fr_0.7fr_6rem]";
const headRowClass =
  "mt-1 grid gap-2 border-b border-[var(--brand-line)] pb-1 text-[11px] font-medium tracking-[0.08em] whitespace-nowrap text-[var(--brand-text-3)] uppercase";
const rowClass =
  "grid items-center gap-2 border-b border-[var(--brand-line)]/80 leading-[1.25] whitespace-nowrap";

function rowStyle(tier: WorksheetTier): React.CSSProperties {
  return { fontSize: `${tier.entryPx}px`, paddingTop: tier.rowPadPx, paddingBottom: tier.rowPadPx };
}

function RxTable({
  rows,
  tier,
  blank,
  startAt = 0,
}: {
  rows: WorksheetPrescription[];
  tier: WorksheetTier;
  blank: boolean;
  startAt?: number;
}) {
  const all: Array<WorksheetPrescription | null> = blank ? [...rows, null] : rows;
  return (
    <>
      <div className={cn(headRowClass, RX_COLS)}>
        <span>#</span>
        <span>Drug name</span>
        <span>Dosage</span>
        <span>How often</span>
        <span>Generic</span>
      </div>
      {all.map((row, index) => (
        <div key={row?.id ?? "rx-blank"} className={cn(rowClass, RX_COLS)} style={rowStyle(tier)}>
          <span className="text-[var(--brand-text-3)]">{startAt + index + 1}</span>
          <span className="truncate">{row?.name || "\u00a0"}</span>
          <span className="truncate">{row?.dosage || ""}</span>
          <span className="truncate">{row?.frequency || ""}</span>
          <span className="truncate">{row ? (row.genericsOk ? "Generic OK" : "Brand only") : ""}</span>
        </div>
      ))}
    </>
  );
}

function DocTable({
  rows,
  tier,
  blank,
}: {
  rows: WorksheetProvider[];
  tier: WorksheetTier;
  blank: boolean;
}) {
  const all: Array<WorksheetProvider | null> = blank ? [...rows, null] : rows;
  return (
    <>
      <div className={cn(headRowClass, DOC_COLS)}>
        <span>Doctor</span>
        <span>Practice / clinic</span>
        <span>Specialty</span>
        <span>City</span>
        <span>Keep?</span>
      </div>
      {all.map((row) => (
        <div key={row?.id ?? "doc-blank"} className={cn(rowClass, DOC_COLS)} style={rowStyle(tier)}>
          <span className="truncate">{row?.name || "\u00a0"}</span>
          <span className="truncate">{row?.practice || ""}</span>
          <span className="truncate">{row?.specialistType || ""}</span>
          <span className="min-w-0 whitespace-normal leading-snug">{row?.address || ""}</span>
          <span>
            {row?.mustKeep === true && (
              <span className="rounded-full bg-[var(--brand-amber-tint)] px-2 py-0.5 text-[11px] font-medium text-[var(--brand-amber-text)]">
                Must keep
              </span>
            )}
            {row?.mustKeep === false && (
              <span className="rounded-full bg-[var(--brand-surface)] px-2 py-0.5 text-[11px] text-[var(--brand-text-3)]">
                Flexible
              </span>
            )}
          </span>
        </div>
      ))}
    </>
  );
}

function ConsultBox({ inline = false }: { inline?: boolean }) {
  return (
    <section
      className={cn(
        "rounded-xl border-2 border-[var(--brand-ink)] px-3",
        inline ? "w-[3.1in] shrink-0 py-2" : "py-2.5"
      )}
    >
      <h3 className="text-[11px] font-medium tracking-[0.12em] uppercase">Your Consult</h3>
      <p className={cn("text-[13px]", inline ? "mt-1" : "mt-2")}>Date & time</p>
      <div className={cn("border-b border-[var(--brand-ink)]", inline ? "mt-3" : "mt-3")} />
      <p className={cn("text-[13px]", inline ? "mt-1.5" : "mt-3")}>Email: {BRAND.email}</p>
    </section>
  );
}

function SheetHeader({
  prepared,
  page,
  pageCount,
}: {
  prepared: string;
  page: number;
  pageCount: number;
}) {
  return (
    <header className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--brand-ink)] pb-2">
      <div>
        <Wordmark className="h-8 sm:h-8" />
        <p className="mt-1 text-[11px] text-[var(--brand-ink-soft)]">
          <PoweredBy />
        </p>
      </div>
      <p className="text-right text-[12px] leading-snug">
        <span className="block font-medium">Medicare Worksheet</span>
        <span className="text-[var(--brand-text-3)]">
          Prepared {prepared} · Page {page} of {pageCount}
        </span>
      </p>
    </header>
  );
}

function Summary({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="rounded-lg bg-[var(--brand-surface)] px-2 py-1.5">
      <p className="text-[10px] font-medium tracking-[0.08em] text-[var(--brand-text-3)] uppercase">{label}</p>
      <p className="h-5 truncate text-[13px] leading-5 font-medium">{value}</p>
      <p className="h-4 truncate text-[11px] leading-4 text-[var(--brand-ink-soft)]">{detail || "\u00a0"}</p>
    </div>
  );
}

function Section({
  n,
  title,
  note,
  children,
}: {
  n: number;
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-2 shrink-0">
      <SectionHeading n={n} title={title} meta={note} />
      <div className="mt-1.5">{children}</div>
    </section>
  );
}

function SectionHeading({ n, title, meta }: { n: number; title: string; meta?: string }) {
  return (
    <div className="flex shrink-0 items-baseline justify-between gap-3">
      <h2 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[1.15rem] leading-none">
        <span className="inline-flex size-6 items-center justify-center rounded-full bg-[var(--brand-ink)] text-[12px] text-white">
          {n}
        </span>
        {title}
      </h2>
      {meta ? <p className="text-[12px] text-[var(--brand-text-3)]">{meta}</p> : null}
    </div>
  );
}

function Field({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2" : undefined}>
      <dt className="text-[10px] tracking-[0.06em] text-[var(--brand-text-3)] uppercase">{label}</dt>
      <dd className="h-6 truncate border-b border-[var(--brand-line)] leading-6 font-medium">
        {value.trim() || "\u00a0"}
      </dd>
    </div>
  );
}

function PaperQuestion({
  label,
  value,
  children,
}: {
  label: string;
  value: boolean | null;
  children?: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-[12px] leading-snug">
        <p>{label}</p>
        <p className="shrink-0 whitespace-nowrap">
          <span>Yes {value === true ? "☑" : "☐"}</span>
          <span className="ml-2">No {value === false ? "☑" : "☐"}</span>
        </p>
      </div>
      {children ? (
        <div className="mt-0.5 ml-3 border-l border-[var(--brand-line)] pl-3">{children}</div>
      ) : null}
    </div>
  );
}
