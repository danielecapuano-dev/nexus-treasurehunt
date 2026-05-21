import Link from "next/link";
import { notFound } from "next/navigation";
import { promises as fs } from "fs";
import path from "path";
import styles from "./DocumentPage.module.css";

interface PageProps {
  params: { stepId: string };
  searchParams?: { from?: string };
}

interface DocumentRow {
  cells: string[];
}

interface ParsedDocument {
  heading: string;
  meta: string;
  columns: string[];
  rows: DocumentRow[];
}

function safeReturnPath(from: string | undefined, stepId: string) {
  if (from && from.startsWith("/") && !from.startsWith("//")) {
    const separator = from.includes("?") ? "&" : "?";
    if (from === "/") return "/?skipIntro=1&resumeStep=1";
    return `${from}${separator}resumeStep=1`;
  }
  return stepId === "1" ? "/?skipIntro=1&resumeStep=1" : `/step/${stepId}?resumeStep=1`;
}

function parseTraceText(raw: string): ParsedDocument {
  const lines = raw.split("\n");
  const heading = lines[0]?.trim() || "NEXUS WORK ACTIVITY TRACE";
  const meta = lines[1]?.trim() || "";
  const rows: DocumentRow[] = [];

  for (const line of lines.slice(5)) {
    if (!line.trim() || line.startsWith("NEXUS TRACE ARCHIVE")) break;
    rows.push({
      cells: [
        line.slice(0, 12).trim(),
        line.slice(12, 20).trim(),
        line.slice(20, 54).trim(),
        line.slice(54, 66).trim(),
        line.slice(66, 75).trim(),
        line.slice(75, 85).trim(),
        line.slice(85).trim(),
      ],
    });
  }

  return {
    heading,
    meta,
    columns: ["DATA", "ORA", "ATTIVITA'", "PROGETTO", "DURATA", "ORIGINE", "STATO"],
    rows,
  };
}

function parseFragmentText(raw: string): ParsedDocument {
  const lines = raw.split("\n");
  const heading = lines[0]?.trim() || "ARCHIVIO TEMPORALE";
  const meta = lines[1]?.trim() || "";
  const rows: DocumentRow[] = [];

  for (const line of lines.slice(7)) {
    if (!line.trim() || line.startsWith("AREA DI RICOSTRUZIONE")) break;
    rows.push({
      cells: [
        line.slice(0, 10).trim(),
        line.slice(10, 26).trim(),
        line.slice(26, 44).trim(),
        line.slice(44, 52).trim(),
        line.slice(52).trim(),
      ],
    });
  }

  return {
    heading,
    meta,
    columns: ["ID", "CONTENITORE", "FRAMMENTO", "MIN", "NOTA"],
    rows,
  };
}

function parseDocumentText(raw: string): ParsedDocument {
  return raw.includes("CONTENITORE") ? parseFragmentText(raw) : parseTraceText(raw);
}

export default async function DocumentPage({ params, searchParams }: PageProps) {
  if (!/^\d+$/.test(params.stepId)) notFound();

  const padded = params.stepId.padStart(2, "0");
  const filePath = path.join(
    process.cwd(),
    "content",
    "attachments",
    `step_${padded}.txt`
  );

  let raw: string;
  try {
    raw = await fs.readFile(filePath, "utf-8");
  } catch {
    notFound();
  }

  const { heading, meta, columns, rows } = parseDocumentText(raw);
  const returnPath = safeReturnPath(searchParams?.from, params.stepId);

  return (
    <section className={styles.page}>
      <div className={styles.toolbar}>
        <div className={styles.title}>lettura in corso</div>
        <Link className={styles.closeLink} href={returnPath}>
          [ chiudi ]
        </Link>
      </div>

      <article className={styles.document}>
        <h1 className={styles.heading}>{heading}</h1>
        <div className={styles.meta}>{meta}</div>

        <table className={styles.table}>
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column}>{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={`${row.cells.join("-")}-${index}`}>
                {row.cells.map((cell, cellIndex) => (
                  <td key={`${columns[cellIndex]}-${cellIndex}`}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        <div className={styles.cards}>
          {rows.map((row, index) => (
            <div className={styles.card} key={`${row.cells.join("-")}-${index}`}>
              {row.cells.map((cell, cellIndex) => (
                <div className={styles.field} key={`${columns[cellIndex]}-${cellIndex}`}>
                  <div className={styles.label}>{columns[cellIndex]}</div>
                  <div className={`${styles.value} ${cellIndex === 2 ? styles.activity : ""}`}>
                    {cell}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </article>
    </section>
  );
}
