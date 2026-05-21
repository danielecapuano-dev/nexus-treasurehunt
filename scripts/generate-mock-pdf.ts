#!/usr/bin/env node
// Genera il PDF attivita' per lo step 2.
// La risposta corretta è il contenitore con più minuti dispersi: "beta".
// Uso: npx tsx scripts/generate-mock-pdf.ts
import { PDFDocument, PDFPage, StandardFonts, grayscale } from "pdf-lib";
import { promises as fs } from "fs";
import path from "path";

const OUTPUT_PATH = path.join(
  process.cwd(),
  "content",
  "attachments",
  "step_02.pdf"
);
const OUTPUT_TEXT_PATH = path.join(
  process.cwd(),
  "content",
  "attachments",
  "step_02.txt"
);

const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 842;
const MARGIN = 54;
const ROW_HEIGHT = 24;

type FontPair = {
  regular: Awaited<ReturnType<PDFDocument["embedFont"]>>;
  bold: Awaited<ReturnType<PDFDocument["embedFont"]>>;
};

type Fragment = {
  marker: string;
  container: "alpha" | "beta" | "gamma" | "delta";
  activity: string;
  minutes: number;
  note: string;
};

const fragments: Fragment[] = [
  { marker: "02.11", container: "gamma", activity: "correzione", minutes: 8, note: "ripresa manuale" },
  { marker: "02.03", container: "beta", activity: "ricerca", minutes: 12, note: "cartella non trovata" },
  { marker: "02.14", container: "alpha", activity: "attesa", minutes: 7, note: "stato sospeso" },
  { marker: "02.08", container: "delta", activity: "interruzione", minutes: 6, note: "contesto perso" },
  { marker: "02.01", container: "beta", activity: "ricerca", minutes: 18, note: "doppio passaggio" },
  { marker: "02.16", container: "gamma", activity: "correzione", minutes: 11, note: "dato duplicato" },
  { marker: "02.05", container: "alpha", activity: "attesa", minutes: 3, note: "blocco breve" },
  { marker: "02.19", container: "delta", activity: "interruzione", minutes: 4, note: "riapertura flusso" },
  { marker: "02.09", container: "beta", activity: "ricerca", minutes: 9, note: "fonte ambigua" },
  { marker: "02.22", container: "gamma", activity: "correzione", minutes: 5, note: "verifica ripetuta" },
  { marker: "02.06", container: "alpha", activity: "attesa", minutes: 5, note: "sincronizzazione" },
  { marker: "02.18", container: "beta", activity: "ricerca", minutes: 14, note: "ricostruzione" },
  { marker: "02.12", container: "delta", activity: "interruzione", minutes: 7, note: "nuova partenza" },
  { marker: "02.04", container: "gamma", activity: "correzione", minutes: 6, note: "micro errore" },
  { marker: "02.15", container: "alpha", activity: "attesa", minutes: 12, note: "risposta tardiva" },
];

function drawText(
  page: PDFPage,
  text: string,
  x: number,
  y: number,
  size: number,
  font: FontPair["regular"],
  shade = 0.08
) {
  page.drawText(text, {
    x,
    y,
    size,
    font,
    color: grayscale(shade),
  });
}

function drawHeader(page: PDFPage, fonts: FontPair) {
  const { width, height } = page.getSize();

  drawText(page, "ARCHIVIO TEMPORALE / NODO 02", MARGIN, height - MARGIN, 12, fonts.bold, 0.02);
  drawText(
    page,
    "frammenti non consolidati - ricostruzione manuale richiesta",
    MARGIN,
    height - MARGIN - 18,
    8,
    fonts.regular,
    0.36
  );

  page.drawLine({
    start: { x: MARGIN, y: height - MARGIN - 32 },
    end: { x: width - MARGIN, y: height - MARGIN - 32 },
    thickness: 0.5,
    color: grayscale(0.42),
  });
}

function drawInstructions(page: PDFPage, fonts: FontPair) {
  const y = PAGE_HEIGHT - MARGIN - 64;
  const lines = [
    "Ogni riga sembra piccola mentre accade.",
    "Solo il totale mostra quanto tempo ha davvero cambiato posto.",
    "",
    "Somma i minuti di ogni contenitore.",
    "Il nome del contenitore con il totale più alto è la chiave del nodo successivo.",
  ];

  lines.forEach((line, index) => {
    drawText(page, line, MARGIN, y - index * 15, 9, fonts.regular, line ? 0.12 : 0.5);
  });
}

function drawTableHeader(page: PDFPage, fonts: FontPair, y: number) {
  const headers = [
    ["ID", MARGIN],
    ["CONTENITORE", MARGIN + 62],
    ["FRAMMENTO", MARGIN + 162],
    ["MIN", MARGIN + 302],
    ["NOTA", MARGIN + 354],
  ] as const;

  headers.forEach(([label, x]) => {
    drawText(page, label, x, y, 7, fonts.bold, 0.2);
  });

  page.drawLine({
    start: { x: MARGIN, y: y - 7 },
    end: { x: PAGE_WIDTH - MARGIN, y: y - 7 },
    thickness: 0.4,
    color: grayscale(0.62),
  });
}

function drawFragmentRow(page: PDFPage, fonts: FontPair, row: Fragment, y: number, index: number) {
  if (index % 2 === 0) {
    page.drawRectangle({
      x: MARGIN - 4,
      y: y - 6,
      width: PAGE_WIDTH - MARGIN * 2 + 8,
      height: ROW_HEIGHT - 4,
      color: grayscale(0.972),
    });
  }

  drawText(page, row.marker, MARGIN, y, 8, fonts.regular);
  drawText(page, row.container, MARGIN + 62, y, 8, fonts.bold);
  drawText(page, row.activity, MARGIN + 162, y, 8, fonts.regular);
  drawText(page, String(row.minutes).padStart(2, "0"), MARGIN + 302, y, 8, fonts.bold);
  drawText(page, row.note, MARGIN + 354, y, 8, fonts.regular, 0.18);
}

function drawTotalsArea(page: PDFPage, fonts: FontPair, y: number) {
  const containers = ["alpha", "beta", "gamma", "delta"];
  const boxWidth = 108;
  const boxHeight = 42;
  const gap = 9;

  drawText(page, "AREA DI RICOSTRUZIONE", MARGIN, y + 18, 7, fonts.bold, 0.24);

  containers.forEach((container, index) => {
    const x = MARGIN + index * (boxWidth + gap);

    page.drawRectangle({
      x,
      y: y - boxHeight,
      width: boxWidth,
      height: boxHeight,
      borderColor: grayscale(0.58),
      borderWidth: 0.6,
      color: grayscale(0.985),
    });

    drawText(page, container, x + 10, y - 15, 8, fonts.bold, 0.12);
    drawText(page, "totale: ______ min", x + 10, y - 31, 7, fonts.regular, 0.24);
  });
}

function drawFooter(page: PDFPage, fonts: FontPair) {
  page.drawLine({
    start: { x: MARGIN, y: MARGIN + 24 },
    end: { x: PAGE_WIDTH - MARGIN, y: MARGIN + 24 },
    thickness: 0.4,
    color: grayscale(0.62),
  });

  drawText(
    page,
    "Il tempo disperso raramente fa rumore. Si riconosce solo quando viene ricomposto.",
    MARGIN,
    MARGIN + 9,
    7,
    fonts.regular,
    0.42
  );
}

function pad(value: string, width: number) {
  return value.length >= width ? value.slice(0, width) : value.padEnd(width, " ");
}

function buildTextExport() {
  const lines = [
    "ARCHIVIO TEMPORALE / NODO 02",
    "frammenti non consolidati - ricostruzione manuale richiesta",
    "",
    "Somma i minuti di ogni contenitore. Il nome del contenitore con il totale più alto è la chiave.",
    "",
    `${pad("ID", 10)}${pad("CONTENITORE", 16)}${pad("FRAMMENTO", 18)}${pad("MIN", 8)}NOTA`,
    "-".repeat(80),
  ];

  for (const row of fragments) {
    lines.push(
      `${pad(row.marker, 10)}${pad(row.container, 16)}${pad(row.activity, 18)}${pad(String(row.minutes), 8)}${row.note}`
    );
  }

  lines.push(
    "",
    "AREA DI RICOSTRUZIONE",
    "alpha: ______ min",
    "beta:  ______ min",
    "gamma: ______ min",
    "delta: ______ min",
    "",
    "Il tempo disperso raramente fa rumore. Si riconosce solo quando viene ricomposto."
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

  const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  drawHeader(page, fonts);
  drawInstructions(page, fonts);

  let y = PAGE_HEIGHT - 214;
  drawTableHeader(page, fonts, y);
  y -= 25;

  fragments.forEach((fragment, index) => {
    drawFragmentRow(page, fonts, fragment, y, index);
    y -= ROW_HEIGHT;
  });

  drawTotalsArea(page, fonts, y - 16);
  drawFooter(page, fonts);

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  const pdfBytes = await pdfDoc.save();
  await fs.writeFile(OUTPUT_PATH, pdfBytes);
  await fs.writeFile(OUTPUT_TEXT_PATH, buildTextExport(), "utf-8");

  console.log(`PDF generato: ${OUTPUT_PATH}`);
  console.log(`Testo generato: ${OUTPUT_TEXT_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
