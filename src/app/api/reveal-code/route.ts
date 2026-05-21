export const runtime = "nodejs";

import { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";
import {
  getCodeForSession,
  isExhausted,
  incrementCounter,
  decrementCounter,
  assignCode,
} from "@/lib/codeStore";
import { generateCode } from "@/lib/platformApi";
import { trackEvent } from "@/lib/posthog";
import { jsonOk, err401, err500 } from "@/lib/apiResponse";

export async function GET(request: NextRequest) {
  const token = request.cookies.get("progress_token")?.value;
  if (!token) return err401();

  const payload = await verifyToken(token);
  if (!payload || !payload.completed) return err401();

  const sessionId = payload.sub;

  // Idempotent: return already-assigned code for this session
  const existing = getCodeForSession(sessionId);
  if (existing) {
    trackEvent("reveal_reached", { sessionId, idempotent: true });
    return jsonOk({
      exhausted: false,
      code: existing,
      platformUrl: buildPlatformUrl(),
    });
  }

  // Check exhausted before trying to increment
  if (isExhausted()) {
    trackEvent("codes_exhausted_seen", { sessionId });
    return jsonOk({ exhausted: true });
  }

  // Atomic increment (in-memory — race-safe in single process)
  const incremented = incrementCounter();
  if (!incremented) {
    trackEvent("codes_exhausted_seen", { sessionId });
    return jsonOk({ exhausted: true });
  }

  // Call platform API (mock in v0)
  let code: string;
  try {
    code = await generateCode();
  } catch {
    decrementCounter(); // rollback
    return err500();
  }

  // Persist assignment
  assignCode(sessionId, code);
  trackEvent("code_distributed", { sessionId, code });
  trackEvent("reveal_reached", { sessionId });

  return jsonOk({
    exhausted: false,
    code,
    platformUrl: buildPlatformUrl(),
  });
}

function buildPlatformUrl(): string {
  const base = process.env.NEXT_PUBLIC_PLATFORM_URL ?? "#";
  return `${base}?ref=treasurehunt`;
}
