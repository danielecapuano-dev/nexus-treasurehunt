export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { verifyToken } from "@/lib/auth";
import { parseStepsConfig } from "@/lib/steps";
import { stripPdfMetadata } from "@/lib/pdfStrip";
import { err401, err403 } from "@/lib/apiResponse";

interface RouteParams {
  params: { stepId: string };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const { stepId: rawStepId } = params;

  // Path traversal prevention (advisor note)
  if (!/^\d+$/.test(rawStepId)) {
    return new NextResponse(JSON.stringify({ error: "NOT_FOUND" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  const stepId = parseInt(rawStepId, 10);
  const config = parseStepsConfig();

  if (stepId < 1 || stepId > config.steps.length) {
    return new NextResponse(JSON.stringify({ error: "NOT_FOUND" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (stepId > 1) {
    // Verify token
    const token = request.cookies.get("progress_token")?.value;
    if (!token) return err401();

    const payload = await verifyToken(token);
    if (!payload) return err401();

    // Check access: token.step >= stepId (user must have reached this step or beyond)
    if (payload.step < stepId) return err403();
  }

  const format = request.nextUrl.searchParams.get("format");
  const isTextFormat = format === "text";

  // Read attachment from filesystem
  const padded = String(stepId).padStart(2, "0");
  const attachmentPath = path.join(
    process.cwd(),
    "content",
    "attachments",
    `step_${padded}.${isTextFormat ? "txt" : "pdf"}`
  );

  if (format && !isTextFormat) {
    return new NextResponse(JSON.stringify({ error: "NOT_FOUND" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  let pdfBytes: Buffer;
  try {
    pdfBytes = await fs.readFile(attachmentPath);
  } catch {
    return new NextResponse(JSON.stringify({ error: "NOT_FOUND" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (isTextFormat) {
    return new NextResponse(pdfBytes.toString("utf-8"), {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": 'inline; filename="documento.txt"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Request-Id": crypto.randomUUID(),
      },
    });
  }

  // Strip PDF metadata before serving
  const stripped = await stripPdfMetadata(new Uint8Array(pdfBytes));

  return new NextResponse(Buffer.from(stripped), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="documento.pdf"',
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Request-Id": crypto.randomUUID(),
    },
  });
}
