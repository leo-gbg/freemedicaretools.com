/**
 * In-memory worksheet PDF drawn from the same sheet content as the print view.
 * Nothing is written to disk. pdfkit stays external so its standard fonts load.
 * MBI and Medicaid ID are left out. The header does not name an agency.
 */

import createPdf from "pdfkit";
import { BRAND } from "../brand";
import type { ClientWorksheet, WorksheetPrescription, WorksheetProvider } from "./client-worksheet";
import {
  contactFields,
  continuationTier,
  DOC_HEADERS,
  genericLabel,
  keepLabel,
  medicaidBenefit,
  medicareBenefit,
  otherBenefits,
  RX_HEADERS,
  sheetIntro,
  summaryCards,
  summaryDetail,
  WORKSHEET_BRING,
  WORKSHEET_IDENTIFIERS_EXCLUDED,
  WORKSHEET_NOT_STORED,
  worksheetFooter,
  worksheetRows,
  type SheetField,
  type YesNoQuestion,
} from "./worksheet-sheet";
import type { WorksheetTier } from "./worksheet-layout";

const INK = "#0c2430";
const SOFT = "#34505c";
const TEXT3 = "#4a6470";
const TEAL = "#1f6f63";
const SURFACE = "#f8faf9";
const LINE = "#dce6e2";
const AMBER_TEXT = "#9a5b12";
const AMBER_TINT = "#f3ebdd";

const PAGE_W = 612;
const PAGE_H = 792;
const MARGIN_X = 36;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

function openPdf(options: PDFKit.PDFDocumentOptions): PDFKit.PDFDocument {
  const PDFDocument = createPdf as unknown as {
    new (options?: PDFKit.PDFDocumentOptions): PDFKit.PDFDocument;
  };
  return new PDFDocument(options);
}

function clip(doc: PDFKit.PDFDocument, text: string, width: number): string {
  const value = text.replace(/\s+/g, " ").trim();
  if (!value || doc.widthOfString(value) <= width) return value;
  let end = value.length;
  while (end > 1 && doc.widthOfString(`${value.slice(0, end)}…`) > width) end -= 1;
  return `${value.slice(0, end)}…`;
}

export function renderWorksheetPdf(data: ClientWorksheet): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = openPdf({
      size: "LETTER",
      compress: false,
      bufferPages: true,
      margins: { top: 28, bottom: 28, left: MARGIN_X, right: MARGIN_X },
      info: {
        Title: "Medicare Worksheet",
        Author: BRAND.domain,
        Creator: BRAND.domain,
      },
    });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const rows = worksheetRows(data);
    const counts = {
      rxCount: rows.prescriptions.length,
      genericCount: rows.genericCount,
      docCount: rows.providers.length,
      mustKeep: rows.mustKeep,
    };
    drawPageOne(doc, data, counts, rows.layout.pageCount);
    drawTablePage(doc, {
      prepared: data.completedAt || "—",
      page: 2,
      pageCount: rows.layout.pageCount,
      tier: rows.layout.tier,
      prescriptions: rows.layout.pageTwoRx,
      providers: rows.layout.pageTwoDocs,
      rxTotal: counts.rxCount,
      docTotal: counts.docCount,
      genericCount: counts.genericCount,
      mustKeep: counts.mustKeep,
      rxStart: 0,
      continued: rows.layout.pageCount === 3,
      notes: data.notesForAgent,
    });
    if (rows.layout.pageCount === 3) {
      drawContinuedPage(doc, {
        prepared: data.completedAt || "—",
        prescriptions: rows.layout.overflowRx,
        providers: rows.layout.overflowDocs,
        rxStart: rows.layout.pageTwoRx.length,
      });
    }
    doc.end();
  });
}

function drawPageOne(
  doc: PDFKit.PDFDocument,
  data: ClientWorksheet,
  counts: { rxCount: number; genericCount: number; docCount: number; mustKeep: number },
  pageCount: 2 | 3,
) {
  let y = drawHeader(doc, data.completedAt || "—", 1, pageCount);
  const intro = sheetIntro(data);
  doc.font("Helvetica-Bold").fontSize(20).fillColor(INK).text(intro.name, MARGIN_X, y, { width: CONTENT_W });
  y = doc.y + 2;
  doc.font("Helvetica").fontSize(9).fillColor(SOFT).text(intro.line, MARGIN_X, y, { width: CONTENT_W });
  y = doc.y + 3;
  doc.font("Helvetica").fontSize(8.5).fillColor(SOFT).text(WORKSHEET_NOT_STORED, MARGIN_X, y, { width: CONTENT_W });
  y = doc.y + 8;
  y = drawSummaries(doc, y, summaryCards(data, counts), data, counts);
  y = drawSectionHeading(doc, y, 1, "Name & contact");
  y = drawFieldGrid(doc, y, contactFields(data));
  y = drawSectionHeading(doc, y + 4, 2, "Your benefits", "For your records");
  y = drawQuestion(doc, y, medicareBenefit(data, false));
  y = drawQuestion(doc, y, medicaidBenefit(data, false));
  doc.font("Helvetica").fontSize(8).fillColor(SOFT).text(WORKSHEET_IDENTIFIERS_EXCLUDED, MARGIN_X + 10, y, {
    width: CONTENT_W - 10,
  });
  y = doc.y + 6;
  y = drawQuestionGrid(doc, y, otherBenefits(data));
  y = drawFieldGrid(doc, y, [{ label: "Coverage notes", value: data.otherCoverageNotes, wide: true }]);
  y += 6;
  drawBringAndConsult(doc, y);
  drawFooter(doc, worksheetFooter(1));
}

function drawTablePage(
  doc: PDFKit.PDFDocument,
  input: {
    prepared: string;
    page: 2;
    pageCount: 2 | 3;
    tier: WorksheetTier;
    prescriptions: WorksheetPrescription[];
    providers: WorksheetProvider[];
    rxTotal: number;
    docTotal: number;
    genericCount: number;
    mustKeep: number;
    rxStart: number;
    continued: boolean;
    notes: string;
  },
) {
  doc.addPage({ size: "LETTER", margins: { top: 28, bottom: 28, left: MARGIN_X, right: MARGIN_X } });
  let y = drawHeader(doc, input.prepared, input.page, input.pageCount);
  const more = input.continued ? " · more on page 3" : "";
  const rxMeta = `${input.rxTotal} medication${input.rxTotal === 1 ? "" : "s"} · ${input.genericCount} generic OK${input.rxTotal > input.prescriptions.length ? more : ""}`;
  y = drawSectionHeading(doc, y, 3, "Prescriptions", rxMeta);
  y = drawRxTable(doc, y, input.prescriptions, input.tier, input.tier.blankRxRow || input.prescriptions.length === 0, input.rxStart);
  const docMeta = `${input.docTotal} provider${input.docTotal === 1 ? "" : "s"} · ${input.mustKeep} must keep${input.docTotal > input.providers.length ? more : ""}`;
  y = drawSectionHeading(doc, y + 8, 4, "Doctors & specialists", docMeta);
  y = drawDocTable(doc, y, input.providers, input.tier, input.tier.blankDocRow || input.providers.length === 0);
  y = drawSectionHeading(doc, y + 8, 5, "Notes");
  doc.font("Helvetica").fontSize(10).fillColor(INK);
  const notes = input.notes.trim().slice(0, 240) || " ";
  doc.font("Helvetica").fontSize(10).fillColor(INK).text(notes, MARGIN_X, y, { width: CONTENT_W });
  if (input.tier.noteLine) {
    const lineY = Math.min(doc.y + 10, PAGE_H - 78);
    doc.moveTo(MARGIN_X, lineY).lineTo(MARGIN_X + CONTENT_W, lineY).strokeColor(LINE).lineWidth(0.6).stroke();
  }
  drawFooter(doc, worksheetFooter(2));
}

function drawContinuedPage(
  doc: PDFKit.PDFDocument,
  input: {
    prepared: string;
    prescriptions: WorksheetPrescription[];
    providers: WorksheetProvider[];
    rxStart: number;
  },
) {
  doc.addPage({ size: "LETTER", margins: { top: 28, bottom: 28, left: MARGIN_X, right: MARGIN_X } });
  let y = drawHeader(doc, input.prepared, 3, 3);
  doc.font("Helvetica").fontSize(9).fillColor(SOFT).text("PAGE 3 · CONTINUED", MARGIN_X, y, { characterSpacing: 0.6 });
  y = doc.y + 8;
  const tier = continuationTier();
  if (input.prescriptions.length > 0) {
    y = drawSectionHeading(doc, y, 3, "Prescriptions, continued");
    y = drawRxTable(doc, y, input.prescriptions, tier, false, input.rxStart);
    y += 8;
  }
  if (input.providers.length > 0) {
    y = drawSectionHeading(doc, y, 4, "Doctors & specialists, continued");
    drawDocTable(doc, y, input.providers, tier, false);
  }
  drawFooter(doc, worksheetFooter(3));
}

function drawHeader(doc: PDFKit.PDFDocument, prepared: string, page: number, pageCount: number): number {
  const y = 28;
  doc.font("Helvetica-Bold").fontSize(13).fillColor(TEAL).text("freemedicaretools", MARGIN_X, y, { lineBreak: false });
  doc.font("Helvetica-Bold").fontSize(11).fillColor(INK).text("Medicare Worksheet", MARGIN_X, y, {
    width: CONTENT_W,
    align: "right",
    lineBreak: false,
  });
  doc.font("Helvetica").fontSize(8).fillColor(TEXT3).text(`Prepared ${prepared || "—"} · Page ${page} of ${pageCount}`, MARGIN_X, y + 14, {
    width: CONTENT_W,
    align: "right",
  });
  const rule = y + 28;
  doc.moveTo(MARGIN_X, rule).lineTo(MARGIN_X + CONTENT_W, rule).strokeColor(INK).lineWidth(1).stroke();
  return rule + 10;
}

function drawSummaries(
  doc: PDFKit.PDFDocument,
  y: number,
  cards: SheetField[],
  data: ClientWorksheet,
  counts: { genericCount: number },
): number {
  const gap = 6;
  const boxW = (CONTENT_W - gap * 3) / 4;
  const boxH = 42;
  cards.forEach((card, index) => {
    const x = MARGIN_X + index * (boxW + gap);
    doc.roundedRect(x, y, boxW, boxH, 4).fill(SURFACE);
    doc.font("Helvetica").fontSize(7).fillColor(TEXT3).text(card.label.toUpperCase(), x + 5, y + 5, {
      width: boxW - 10,
      lineBreak: false,
    });
    doc.font("Helvetica-Bold").fontSize(10).fillColor(INK);
    doc.text(clip(doc, card.value, boxW - 10), x + 5, y + 16, { width: boxW - 10, lineBreak: false });
    doc.font("Helvetica").fontSize(7.5).fillColor(SOFT);
    doc.text(clip(doc, summaryDetail(data, card.label, counts), boxW - 10), x + 5, y + 29, {
      width: boxW - 10,
      lineBreak: false,
    });
  });
  return y + boxH + 10;
}

function drawSectionHeading(doc: PDFKit.PDFDocument, y: number, n: number, title: string, meta?: string): number {
  doc.circle(MARGIN_X + 8, y + 7, 8).fill(INK);
  doc.font("Helvetica-Bold").fontSize(8).fillColor("#ffffff").text(String(n), MARGIN_X, y + 4, {
    width: 16,
    align: "center",
    lineBreak: false,
  });
  doc.font("Helvetica-Bold").fontSize(13).fillColor(INK).text(title, MARGIN_X + 22, y + 1, { lineBreak: false });
  if (meta) {
    doc.font("Helvetica").fontSize(8).fillColor(TEXT3).text(meta, MARGIN_X, y + 3, {
      width: CONTENT_W,
      align: "right",
      lineBreak: false,
    });
  }
  return y + 20;
}

function drawFieldGrid(doc: PDFKit.PDFDocument, y: number, fields: SheetField[]): number {
  const colW = (CONTENT_W - 16) / 2;
  let cursor = y;
  for (let index = 0; index < fields.length; ) {
    const field = fields[index];
    if (field.wide) {
      drawField(doc, MARGIN_X, cursor, CONTENT_W, field);
      cursor += 24;
      index += 1;
      continue;
    }
    const next = fields[index + 1];
    drawField(doc, MARGIN_X, cursor, colW, field);
    if (next && !next.wide) drawField(doc, MARGIN_X + colW + 16, cursor, colW, next);
    cursor += 24;
    index += next && !next.wide ? 2 : 1;
  }
  return cursor;
}

function drawField(doc: PDFKit.PDFDocument, x: number, y: number, width: number, field: SheetField) {
  doc.font("Helvetica").fontSize(7).fillColor(TEXT3).text(field.label.toUpperCase(), x, y, {
    width,
    lineBreak: false,
  });
  doc.font("Helvetica-Bold").fontSize(9).fillColor(INK);
  doc.text(clip(doc, field.value, width) || " ", x, y + 9, { width, lineBreak: false });
  doc.moveTo(x, y + 21).lineTo(x + width, y + 21).strokeColor(LINE).lineWidth(0.6).stroke();
}

function drawQuestion(doc: PDFKit.PDFDocument, y: number, question: YesNoQuestion): number {
  drawYesNo(doc, MARGIN_X, y, CONTENT_W, question.label, question.value);
  let cursor = y + 14;
  if (question.fields.length > 0) {
    doc.moveTo(MARGIN_X + 8, cursor).lineTo(MARGIN_X + 8, cursor + question.fields.length * 12).strokeColor(LINE).lineWidth(0.6).stroke();
    cursor = drawFieldGrid(doc, cursor, question.fields.map((field) => ({ ...field })));
  }
  return cursor + 2;
}

function drawQuestionGrid(doc: PDFKit.PDFDocument, y: number, questions: YesNoQuestion[]): number {
  const colW = (CONTENT_W - 16) / 2;
  let cursor = y;
  for (let index = 0; index < questions.length; index += 2) {
    drawYesNo(doc, MARGIN_X, cursor, colW, questions[index].label, questions[index].value);
    if (questions[index + 1]) {
      drawYesNo(doc, MARGIN_X + colW + 16, cursor, colW, questions[index + 1].label, questions[index + 1].value);
    }
    cursor += 16;
  }
  return cursor;
}

function drawYesNo(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  width: number,
  label: string,
  value: boolean | null,
) {
  doc.font("Helvetica").fontSize(8.5).fillColor(INK);
  doc.text(clip(doc, label, width - 78), x, y, { width: width - 78, lineBreak: false });
  const boxY = y + 1;
  drawCheck(doc, x + width - 72, boxY, value === true);
  doc.font("Helvetica").fontSize(8).fillColor(INK).text("Yes", x + width - 60, y, { lineBreak: false });
  drawCheck(doc, x + width - 34, boxY, value === false);
  doc.text("No", x + width - 22, y, { lineBreak: false });
}

function drawCheck(doc: PDFKit.PDFDocument, x: number, y: number, on: boolean) {
  doc.rect(x, y, 8, 8).lineWidth(0.8).strokeColor(INK).stroke();
  if (on) {
    doc.moveTo(x + 1.5, y + 4).lineTo(x + 3.2, y + 6.2).lineTo(x + 6.6, y + 1.8).strokeColor(INK).lineWidth(1.1).stroke();
  }
}

function drawBringAndConsult(doc: PDFKit.PDFDocument, y: number) {
  doc.moveTo(MARGIN_X, y).lineTo(MARGIN_X + CONTENT_W, y).strokeColor(INK).lineWidth(0.8).stroke();
  const top = y + 8;
  doc.font("Helvetica").fontSize(8).fillColor(INK).text("IF YOU REQUEST A CONSULT, BRING", MARGIN_X, top, {
    width: CONTENT_W / 2 - 8,
    characterSpacing: 0.4,
  });
  WORKSHEET_BRING.forEach((item, index) => {
    const rowY = top + 16 + index * 14;
    doc.rect(MARGIN_X, rowY, 8, 8).lineWidth(0.7).strokeColor(INK).stroke();
    doc.font("Helvetica").fontSize(9).fillColor(INK).text(item, MARGIN_X + 14, rowY - 1, { lineBreak: false });
  });
  const boxX = MARGIN_X + CONTENT_W / 2 + 8;
  const boxW = CONTENT_W / 2 - 8;
  doc.roundedRect(boxX, top, boxW, 78, 8).lineWidth(1.4).strokeColor(INK).stroke();
  doc.font("Helvetica").fontSize(8).fillColor(INK).text("YOUR CONSULT", boxX + 10, top + 8, { characterSpacing: 0.5 });
  doc.font("Helvetica").fontSize(9).text("Date & time", boxX + 10, top + 24);
  doc.moveTo(boxX + 10, top + 48).lineTo(boxX + boxW - 10, top + 48).strokeColor(INK).lineWidth(0.6).stroke();
  doc.font("Helvetica").fontSize(9).text(`Email: ${BRAND.email}`, boxX + 10, top + 54);
}

function drawRxTable(
  doc: PDFKit.PDFDocument,
  y: number,
  rows: WorksheetPrescription[],
  tier: WorksheetTier,
  blank: boolean,
  startAt: number,
): number {
  const widths = [28, 200, 80, 130, CONTENT_W - 438];
  y = drawTableHead(doc, y, RX_HEADERS, widths);
  const shown: Array<WorksheetPrescription | null> = blank ? [...rows, null] : rows;
  shown.forEach((row, index) => {
    const cells = [
      String(startAt + index + 1),
      row?.name ?? "",
      row?.dosage ?? "",
      row?.frequency ?? "",
      row ? genericLabel(row.genericsOk) : "",
    ];
    y = drawTableRow(doc, y, cells, widths, tier);
  });
  return y;
}

function drawDocTable(
  doc: PDFKit.PDFDocument,
  y: number,
  rows: WorksheetProvider[],
  tier: WorksheetTier,
  blank: boolean,
): number {
  const widths = [130, 130, 100, 90, CONTENT_W - 450];
  y = drawTableHead(doc, y, DOC_HEADERS, widths);
  const shown: Array<WorksheetProvider | null> = blank ? [...rows, null] : rows;
  shown.forEach((row) => {
    const cells = [
      row?.name ?? "",
      row?.practice ?? "",
      row?.specialistType ?? "",
      row?.address ?? "",
      row ? keepLabel(row.mustKeep) : "",
    ];
    y = drawTableRow(doc, y, cells, widths, tier, true);
  });
  return y;
}

function drawTableHead(doc: PDFKit.PDFDocument, y: number, headers: readonly string[], widths: number[]): number {
  let x = MARGIN_X;
  doc.font("Helvetica").fontSize(7.5).fillColor(TEXT3);
  headers.forEach((header, index) => {
    doc.text(header.toUpperCase(), x, y, { width: widths[index] - 4, lineBreak: false });
    x += widths[index];
  });
  const line = y + 11;
  doc.moveTo(MARGIN_X, line).lineTo(MARGIN_X + CONTENT_W, line).strokeColor(LINE).lineWidth(0.7).stroke();
  return line + 4;
}

function drawTableRow(
  doc: PDFKit.PDFDocument,
  y: number,
  cells: string[],
  widths: number[],
  tier: WorksheetTier,
  pill = false,
): number {
  const pad = tier.density === "tight" ? 2 : tier.density === "compact" ? 3 : 5;
  const size = tier.entryPx >= 15 ? 9 : 8.5;
  let x = MARGIN_X;
  doc.font("Helvetica").fontSize(size).fillColor(INK);
  cells.forEach((cell, index) => {
    const last = pill && index === cells.length - 1;
    if (last && cell) {
      const tint = cell === "Must keep" ? AMBER_TINT : SURFACE;
      const color = cell === "Must keep" ? AMBER_TEXT : TEXT3;
      const textW = doc.widthOfString(cell) + 10;
      doc.roundedRect(x, y + 1, Math.min(textW, widths[index] - 4), 12, 6).fill(tint);
      doc.font("Helvetica").fontSize(7.5).fillColor(color).text(cell, x + 5, y + 3, { lineBreak: false });
      doc.font("Helvetica").fontSize(size).fillColor(INK);
    } else {
      doc.fillColor(index === 0 ? TEXT3 : INK).text(clip(doc, cell, widths[index] - 6), x, y + pad - 1, {
        width: widths[index] - 6,
        lineBreak: false,
      });
    }
    x += widths[index];
  });
  const line = y + pad * 2 + 10;
  doc.moveTo(MARGIN_X, line).lineTo(MARGIN_X + CONTENT_W, line).strokeColor(LINE).lineWidth(0.4).stroke();
  return line;
}

function drawFooter(doc: PDFKit.PDFDocument, text: string) {
  const saved = doc.page.margins.bottom;
  doc.page.margins.bottom = 0;
  doc.font("Helvetica").fontSize(7).fillColor(TEXT3);
  const height = doc.heightOfString(text, { width: CONTENT_W });
  const y = PAGE_H - 16 - height;
  doc.moveTo(MARGIN_X, y - 4).lineTo(MARGIN_X + CONTENT_W, y - 4).strokeColor(LINE).lineWidth(0.5).stroke();
  doc.text(text, MARGIN_X, y, { width: CONTENT_W });
  doc.page.margins.bottom = saved;
}
