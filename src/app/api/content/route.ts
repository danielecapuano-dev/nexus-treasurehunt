export const runtime = "nodejs";

import { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";
import { parseStepsConfig } from "@/lib/steps";
import { readStepContent } from "@/lib/content";
import { jsonOk, err401, err500 } from "@/lib/apiResponse";
import type { StepAttachment } from "@/types";

export async function GET(request: NextRequest) {
  const token = request.cookies.get("progress_token")?.value;

  let step = 1;

  if (token) {
    const payload = await verifyToken(token);
    if (!payload) return err401();
    step = payload.step;
  }

  try {
    const content = await readStepContent(step);
    const config = parseStepsConfig();
    const isLast = step === config.steps.length;

    const attachment = buildAttachmentRef(content.attachment, step);

    return jsonOk({
      step,
      content: {
        title: content.title,
        body: content.body,
        // hint: omitted in v0 (requires Redis fail-count — v1 TODO)
      },
      isLast,
      ...(attachment ? { attachment } : {}),
    });
  } catch {
    return err500();
  }
}

function buildAttachmentRef(attachment: StepAttachment | undefined, step: number) {
  if (!attachment) return undefined;

  if (attachment.type === "pdf") {
    return {
      type: "pdf" as const,
      label: attachment.label ?? "ACCEDI AL DOCUMENTO",
      url: `/api/attachment/${step}`,
    };
  }

  if (attachment.type === "video") {
    return {
      type: "video" as const,
      platform: attachment.platform,
      videoId: attachment.videoId,
      startTime: attachment.startTime,
      label: attachment.label,
    };
  }

  return undefined;
}
