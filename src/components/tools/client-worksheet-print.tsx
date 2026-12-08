"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Dialog } from "@base-ui/react/dialog";
import { Wordmark } from "@/components/wordmark";
import { buttonVariants } from "@/components/ui/button";
import { OfficialSourceNote } from "@/components/official-source";
import { BRAND } from "@/lib/brand";
import { hasTenDigitPhone } from "@/lib/format";
import {
  loadWorksheet,
  type ClientWorksheet,
  type WorksheetPrescription,
  type WorksheetProvider,
} from "@/lib/medicare/client-worksheet";
import {
  canConfirmWorksheetEmail,
  initialEmailDialog,
  reduceEmailDialog,
  type EmailDialogState,
} from "@/lib/medicare/worksheet-email-dialog";
import {
  WORKSHEET_CONSENT_TEXT,
  WORKSHEET_CONSENT_VERSION,
  WORKSHEET_SEND_DIALOG_TEXT,
  WORKSHEET_SMS_CONSENT_TEXT,
  WorksheetEmailMessage,
} from "@/lib/medicare/worksheet-email";
import { checkClass } from "@/lib/visual";
import {
  contactFields,
  DOC_HEADERS,
  medicaidBenefit,
  medicareBenefit,
  otherBenefits,
  RX_HEADERS,
  sheetIntro,
  summaryCards,
  summaryDetail,
  WORKSHEET_BRING,
  worksheetFooter,
  worksheetRows,
} from "@/lib/medicare/worksheet-sheet";
import { worksheetTier, type WorksheetTier } from "@/lib/medicare/worksheet-layout";
import { cn } from "@/lib/utils";

export function ClientWorksheetPrintDocument() {
  const [data, setData] = useState<ClientWorksheet | null>(null);
  const [ready, setReady] = useState(false);
  const [dialog, setDialog] = useState<EmailDialogState>(initialEmailDialog);
  const [smsConsent, setSmsConsent] = useState(false);
  const [sendError, setSendError] = useState("");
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

  function applyDialog(action: Parameters<typeof reduceEmailDialog>[1]) {
    setDialog((current) => reduceEmailDialog(current, action).state);
  }

  function openEmail() {
    if (!data || !hasTenDigitPhone(data.phone)) {
      setSendError("Add a 10-digit phone number before sending.");
      return;
    }
    setSendError("");
    setSmsConsent(false);
    applyDialog({ type: "open" });
  }

  function confirmEmail() {
    const result = reduceEmailDialog(dialog, { type: "confirm" });
    setDialog(result.state);
    if (result.post) void postWorksheetEmail(smsConsent);
  }

  async function postWorksheetEmail(textConsent: boolean) {
    if (!data || sendingRef.current) return;
    sendingRef.current = true;
    try {
      const response = await fetch("/api/worksheet-email", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          worksheet: data,
          fmt_hp: honeypotRef.current?.value ?? "",
          consent: true,
          consentVersion: WORKSHEET_CONSENT_VERSION,
          smsConsent: textConsent,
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
        applyDialog({
          type: "error",
          message: message || "We couldn't send the email. Please try again, or use Print / Save as PDF.",
        });
        return;
      }
      sendingRef.current = false;
      applyDialog({
        type: "success",
        message: message || WorksheetEmailMessage.sent,
      });
    } catch {
      sendingRef.current = false;
      applyDialog({
        type: "error",
        message: "We couldn't send the email. Please try again, or use Print / Save as PDF.",
      });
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

  const rows = worksheetRows(data);
  const { prescriptions: rxs, providers: docs, genericCount, mustKeep, layout } = rows;
  const prepared = data.completedAt || "—";

  return (
    <div className="client-worksheet-print-root bg-[#e7eeeb] px-4 py-6 print:bg-white print:p-0">
      <div className="no-print mx-auto mb-6 flex max-w-[8.5in] flex-wrap items-center justify-between gap-3">
        <Link href="/tools/client-worksheet" className="inline-flex min-h-12 items-center text-[var(--brand-teal-deep)]">
          ← Edit worksheet
        </Link>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              if (!data || !hasTenDigitPhone(data.phone)) {
                setSendError("Add a 10-digit phone number to print the worksheet.");
                return;
              }
              setSendError("");
              window.print();
            }}
            className={cn(buttonVariants({ size: "lg" }), "bg-[var(--brand-ink)] text-white hover:bg-[#163544]")}
          >
            Print / Save as PDF
          </button>
          <button
            type="button"
            onClick={openEmail}
            disabled={dialog.phase === "sending" || dialog.phase === "sent"}
            className={cn(
              buttonVariants({ size: "lg", variant: "outline" }),
              "disabled:cursor-not-allowed disabled:opacity-60",
            )}
          >
            {dialog.phase === "sending" ? "Sending…" : dialog.phase === "sent" ? "Sent" : "Email to agent"}
          </button>
        </div>
        <OfficialSourceNote className="basis-full sm:basis-auto sm:text-right" />
        {sendError ? (
          <p role="alert" className="basis-full text-base text-[var(--brand-red-text)]">
            {sendError}
          </p>
        ) : null}
      </div>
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
      <EmailConsentDialog
        dialog={dialog}
        smsConsent={smsConsent}
        onSmsConsent={setSmsConsent}
        onOpenChange={(open) => {
          if (open) applyDialog({ type: "open" });
          else applyDialog({ type: "cancel" });
        }}
        onConfirm={confirmEmail}
      />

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
  const intro = sheetIntro(data);
  const cards = summaryCards(data, { rxCount, genericCount, docCount, mustKeep });
  const medicare = medicareBenefit(data, true);
  const medicaid = medicaidBenefit(data, true);
  return (
    <article className={sheetClass}>
      <SheetHeader prepared={prepared} page={1} pageCount={pageCount} />
      <h1 className="mt-2 font-[family-name:var(--font-display)] text-[1.7rem] leading-tight">{intro.name}</h1>
      <p className="mt-1 text-[13px] text-[var(--brand-ink-soft)]">{intro.line}</p>

      <div className="mt-2 grid grid-cols-4 gap-2">
        {cards.map((card) => (
          <Summary
            key={card.label}
            label={card.label}
            value={card.value}
            detail={summaryDetail(data, card.label, { genericCount })}
          />
        ))}
      </div>

      <Section n={1} title="Name & contact">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-0.5 text-[13px]">
          {contactFields(data).map((field) => (
            <Field key={field.label} label={field.label} value={field.value} wide={field.wide} />
          ))}
        </dl>
      </Section>

      <Section n={2} title="Your benefits" note="For your records">
        <div className="space-y-1.5">
          <PaperQuestion label={medicare.label} value={medicare.value}>
            <div className="grid grid-cols-2 gap-x-6 gap-y-0.5">
              {medicare.fields.map((field) => (
                <Field key={field.label} label={field.label} value={field.value} />
              ))}
            </div>
          </PaperQuestion>
          <PaperQuestion label={medicaid.label} value={medicaid.value}>
            {medicaid.fields.map((field) => (
              <Field key={field.label} label={field.label} value={field.value} />
            ))}
          </PaperQuestion>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1 pt-1">
            {otherBenefits(data).map((question) => (
              <PaperQuestion key={question.label} label={question.label} value={question.value} />
            ))}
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
              {WORKSHEET_BRING.map((item) => (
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
        {worksheetFooter(1)}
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
        {worksheetFooter(2)}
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
        {worksheetFooter(3)}
      </footer>
    </article>
  );
}

function EmailConsentDialog({
  dialog,
  smsConsent,
  onSmsConsent,
  onOpenChange,
  onConfirm,
}: {
  dialog: EmailDialogState;
  smsConsent: boolean;
  onSmsConsent: (value: boolean) => void;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  const sendDisabled = !canConfirmWorksheetEmail(dialog);
  const [beforePhone, afterPhone] = WORKSHEET_SEND_DIALOG_TEXT.split("702-627-2605");
  return (
    <Dialog.Root
      open={dialog.open}
      onOpenChange={(open) => {
        if (!open && dialog.phase === "sending") return;
        onOpenChange(open);
      }}
      modal
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="no-print fixed inset-0 z-50 bg-[#0c2430]/50" />
        <Dialog.Popup className="no-print fixed top-1/2 left-1/2 z-50 flex max-h-[min(100dvh-1.5rem,40rem)] w-[min(100%-1.5rem,36rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl bg-white text-[var(--brand-ink)] shadow-xl outline-none">
          <div className="flex flex-col gap-4 overflow-y-auto p-5">
          <Dialog.Title className="font-[family-name:var(--font-display)] text-2xl leading-tight">
            Before you send
          </Dialog.Title>
          <Dialog.Description className="text-sm leading-relaxed text-[var(--brand-ink-soft)]">
            {beforePhone}
            <a href="tel:+17026272605" className="font-medium text-[var(--brand-teal-deep)] underline underline-offset-4">
              702-627-2605
            </a>
            {afterPhone}{" "}
            <Link
              href="/privacy"
              className="font-medium text-[var(--brand-teal-deep)] underline underline-offset-4"
            >
              Privacy
            </Link>
          </Dialog.Description>
          </div>
          {dialog.message ? (
            <p
              role={dialog.phase === "error" ? "alert" : "status"}
              className={cn("px-5 text-sm", dialog.phase === "error" ? "text-[var(--brand-red-text)]" : "text-[var(--brand-teal-deep)]")}
            >
              {dialog.message}
            </p>
          ) : null}
          {dialog.phase === "sent" ? null : (
            <p className="px-5 pt-2 text-base leading-relaxed text-[var(--brand-ink)]">{WORKSHEET_CONSENT_TEXT}</p>
          )}
          {dialog.phase === "sent" ? null : (
            <label className="mx-5 mt-3 flex items-start gap-3 text-base leading-relaxed text-[var(--brand-ink)]">
              <input
                type="checkbox"
                className={checkClass}
                checked={smsConsent}
                onChange={(event) => onSmsConsent(event.target.checked)}
              />
              <span>{WORKSHEET_SMS_CONSENT_TEXT}</span>
            </label>
          )}
          <div className="flex shrink-0 flex-wrap justify-end gap-2 px-5 pt-3 pb-5">
            <Dialog.Close
              className={cn(buttonVariants({ size: "lg", variant: "outline" }))}
              disabled={dialog.phase === "sending"}
            >
              {dialog.phase === "sent" ? "Close" : "Cancel"}
            </Dialog.Close>
            {dialog.phase === "sent" ? null : (
              <button
                type="button"
                onClick={onConfirm}
                disabled={sendDisabled}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "bg-[var(--brand-ink)] text-white hover:bg-[#163544] disabled:cursor-not-allowed disabled:opacity-60",
                )}
              >
                {dialog.phase === "sending" ? "Sending…" : "Send to agent"}
              </button>
            )}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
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
        {RX_HEADERS.map((header) => (
          <span key={header}>{header}</span>
        ))}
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
        {DOC_HEADERS.map((header) => (
          <span key={header}>{header}</span>
        ))}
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
