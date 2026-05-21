#!/usr/bin/env node
// Genera il PDF per lo step 1.
// La risposta corretta è il nome attività anomalo "nxs-1704-a9".
// Uso: npx tsx scripts/generate-step01-activity-pdf.ts
import { PDFDocument, PDFPage, StandardFonts, rgb, grayscale } from "pdf-lib";
import { promises as fs } from "fs";
import path from "path";

const OUTPUT_PDF_PATH = path.join(
  process.cwd(),
  "content",
  "attachments",
  "step_01.pdf"
);
const OUTPUT_TEXT_PATH = path.join(
  process.cwd(),
  "content",
  "attachments",
  "step_01.txt"
);

const CODE = "NXS-1704-A9";
const PAGE_WIDTH = 595;
const MARGIN = 38;
const ROW_HEIGHT = 13;
const HEADER_HEIGHT = 74;
const TABLE_HEADER_HEIGHT = 18;
const FOOTER_HEIGHT = 64;
const BASE_ROW_COUNT = 94;
const ANOMALY_INDEX = 67;

type FontPair = {
  regular: Awaited<ReturnType<PDFDocument["embedFont"]>>;
  bold: Awaited<ReturnType<PDFDocument["embedFont"]>>;
};

type TraceRow = {
  day: string;
  time: string;
  activity: string;
  project: string;
  duration: string;
  source: string;
  state: string;
};

const activities = [
  "Standup team prodotto",
  "Revisione backlog sprint",
  "Analisi ticket supporto",
  "Controllo report vendite",
  "Scrittura specifiche API",
  "Allineamento customer success",
  "QA dashboard analytics",
  "Pulizia duplicati CRM",
  "Verifica timesheet team",
  "Aggiornamento forecast",
  "Riconciliazione calendario",
  "Triaging segnalazioni interne",
  "Revisione nota operativa",
  "Preparazione retrospettiva",
  "Controllo anomalie accessi",
  "Pulizia board progetto",
  "Brief con team finance",
  "Validazione export CSV",
  "Revisione policy approvazioni",
  "Stesura riepilogo cliente",
  "Normalizzazione task importati",
  "Controllo milestone aperte",
  "Analisi scostamento ore",
  "Aggiornamento piano consegne",
  "Verifica meeting registrati",
  "Consolidamento report giornaliero",
  "Controllo duplicati agenda",
  "Smistamento richieste prodotto",
  "Revisione dashboard operativa",
  "Preparazione materiale demo",
  "Validazione metriche funnel",
  "Sync con reparto sales",
  "Ricerca evidenze audit",
  "Rilettura verbale cliente",
  "Revisione workflow onboarding",
  "Classificazione note sparse",
  "Aggiornamento registro rischi",
  "Pulizia eventi non associati",
  "Verifica permessi workspace",
  "Controllo stato integrazioni",
];

const projects = [
  "NEX-BOARD",
  "OPS-17",
  "REV-Q2",
  "CORE-API",
  "CS-LOG",
  "DASH-09",
  "CRM-OPS",
  "TIME-01",
  "SYNC-24",
  "FLOW-12",
  "AUD-06",
  "PLAN-3",
];

const sources = ["manuale", "calendar", "import", "timer", "sync", "review"];
const states = ["chiuso", "verificato", "catalogato", "normalizzato"];

function makeRows(): TraceRow[] {
  const rows: TraceRow[] = [];
  const days = ["2026-05-12", "2026-05-13", "2026-05-14"];

  for (let i = 0; i < BASE_ROW_COUNT; i += 1) {
    const day = days[Math.floor((i / BASE_ROW_COUNT) * days.length)];
    const baseMinute = (8 * 60 + ((i * 23) % 585)) % (18 * 60);
    const hour = Math.floor(baseMinute / 60);
    const minute = baseMinute % 60;
    const durationMinutes = 9 + ((i * 17) % 74);

    rows.push({
      day,
      time: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
      activity: activities[(i * 7) % activities.length],
      project: projects[(i * 5) % projects.length],
      duration: `${String(Math.floor(durationMinutes / 60)).padStart(2, "0")}:${String(durationMinutes % 60).padStart(2, "0")}`,
      source: sources[(i * 3) % sources.length],
      state: states[(i * 2) % states.length],
    });
  }

  rows.splice(ANOMALY_INDEX, 0, {
    day: "2026-05-14",
    time: "17:04",
    activity: CODE,
    project: "TIME-01",
    duration: "00:01",
    source: "import",
    state: "catalogato",
  });

  return rows;
}

function getPageSize(rowCount: number): [number, number] {
  return [
    PAGE_WIDTH,
    MARGIN + HEADER_HEIGHT + TABLE_HEADER_HEIGHT + rowCount * ROW_HEIGHT + FOOTER_HEIGHT,
  ];
}

function drawHeader(page: PDFPage, fonts: FontPair, rowCount: number) {
  const { width, height } = page.getSize();

  page.drawText("NEXUS WORK ACTIVITY TRACE / AUDIT SNAPSHOT", {
    x: MARGIN,
    y: height - MARGIN,
    size: 11,
    font: fonts.bold,
    color: rgb(0.02, 0.02, 0.02),
  });

  page.drawText(
    `Periodo osservato: 2026-05-12 / 2026-05-14   export continuo   record: ${rowCount}`,
    {
      x: MARGIN,
      y: height - MARGIN - 17,
      size: 7,
      font: fonts.regular,
      color: grayscale(0.35),
    }
  );

  page.drawLine({
    start: { x: MARGIN, y: height - MARGIN - 28 },
    end: { x: width - MARGIN, y: height - MARGIN - 28 },
    thickness: 0.5,
    color: grayscale(0.25),
  });
}

function drawTableHeader(page: PDFPage, fonts: FontPair, y: number) {
  const { width } = page.getSize();
  const headers = [
    ["DATA", MARGIN],
    ["ORA", MARGIN + 72],
    ["ATTIVITA'", MARGIN + 112],
    ["PROGETTO", MARGIN + 292],
    ["DURATA", MARGIN + 362],
    ["ORIGINE", MARGIN + 414],
    ["STATO", MARGIN + 466],
  ] as const;

  for (const [label, x] of headers) {
    page.drawText(label, {
      x,
      y,
      size: 6.5,
      font: fonts.bold,
      color: grayscale(0.18),
    });
  }

  page.drawLine({
    start: { x: MARGIN, y: y - 5 },
    end: { x: width - MARGIN, y: y - 5 },
    thickness: 0.4,
    color: grayscale(0.6),
  });
}

function fitText(value: string, maxChars: number) {
  return value.length > maxChars ? `${value.slice(0, maxChars - 1)}.` : value;
}

function drawRow(page: PDFPage, fonts: FontPair, row: TraceRow, y: number, index: number) {
  const { width } = page.getSize();

  if (index % 2 === 0) {
    page.drawRectangle({
      x: MARGIN - 3,
      y: y - 3,
      width: width - MARGIN * 2 + 6,
      height: ROW_HEIGHT,
      color: grayscale(0.975),
    });
  }

  const values = [
    [row.day, MARGIN, 10],
    [row.time, MARGIN + 72, 5],
    [fitText(row.activity, 30), MARGIN + 112, 30],
    [row.project, MARGIN + 292, 10],
    [row.duration, MARGIN + 362, 5],
    [row.source, MARGIN + 414, 8],
    [row.state, MARGIN + 466, 12],
  ] as const;

  for (const [value, x] of values) {
    page.drawText(value, {
      x,
      y,
      size: 6.7,
      font: fonts.regular,
      color: grayscale(0.08),
    });
  }
}

function drawFooter(page: PDFPage, fonts: FontPair) {
  const { width } = page.getSize();

  page.drawLine({
    start: { x: MARGIN, y: MARGIN + 18 },
    end: { x: width - MARGIN, y: MARGIN + 18 },
    thickness: 0.4,
    color: grayscale(0.55),
  });

  page.drawText(
    "NEXUS TRACE ARCHIVE - export normalizzato - record ordinati per acquisizione",
    {
      x: MARGIN,
      y: MARGIN + 7,
      size: 6,
      font: fonts.regular,
      color: grayscale(0.5),
    }
  );
}

function pad(value: string, width: number) {
  return value.length >= width ? value.slice(0, width) : value.padEnd(width, " ");
}

function buildTextExport(rows: TraceRow[]) {
  const lines = [
    "NEXUS WORK ACTIVITY TRACE / AUDIT SNAPSHOT",
    `Periodo osservato: 2026-05-12 / 2026-05-14   export testo   record: ${rows.length}`,
    "",
    `${pad("DATA", 12)}${pad("ORA", 8)}${pad("ATTIVITA'", 34)}${pad("PROGETTO", 12)}${pad("DURATA", 9)}${pad("ORIGINE", 10)}STATO`,
    "-".repeat(98),
  ];

  for (const row of rows) {
    lines.push(
      `${pad(row.day, 12)}${pad(row.time, 8)}${pad(row.activity, 34)}${pad(row.project, 12)}${pad(row.duration, 9)}${pad(row.source, 10)}${row.state}`
    );
  }

  lines.push(
    "",
    "NEXUS TRACE ARCHIVE - export normalizzato - record ordinati per acquisizione"
  );

  return `${lines.join("\n")}\n`;
}

async function main() {
  const pdfDoc = await PDFDocument.create();

  pdfDoc.setTitle("");
  pdfDoc.setAuthor("");
  pdfDoc.setSubject("");
  pdfDoc.setKeywords([]);
  pdfDoc.setProducer("");
  pdfDoc.setCreator("");
  pdfDoc.setCreationDate(new Date(0));
  pdfDoc.setModificationDate(new Date(0));

  const fonts: FontPair = {
    regular: await pdfDoc.embedFont(StandardFonts.Courier),
    bold: await pdfDoc.embedFont(StandardFonts.CourierBold),
  };

  const rows = makeRows();
  const pageSize = getPageSize(rows.length);
  const page = pdfDoc.addPage(pageSize);
  let y = pageSize[1] - MARGIN - 56;

  drawHeader(page, fonts, rows.length);
  drawTableHeader(page, fonts, y);
  y -= 18;

  rows.forEach((row, index) => {
    drawRow(page, fonts, row, y, index);
    y -= ROW_HEIGHT;
  });

  drawFooter(page, fonts);

  await fs.mkdir(path.dirname(OUTPUT_PDF_PATH), { recursive: true });
  const pdfBytes = await pdfDoc.save();
  await fs.writeFile(OUTPUT_PDF_PATH, pdfBytes);
  await fs.writeFile(OUTPUT_TEXT_PATH, buildTextExport(rows), "utf-8");

  console.log(`PDF generato: ${OUTPUT_PDF_PATH}`);
  console.log(`Testo generato: ${OUTPUT_TEXT_PATH}`);
  console.log(`Record tracciati: ${rows.length}`);
  console.log(`Formato pagina: ${pageSize[0]} x ${pageSize[1]}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
