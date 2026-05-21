export const runtime = "nodejs";

import { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";
import { isExhausted } from "@/lib/codeStore";
import { trackEvent } from "@/lib/posthog";
import { jsonOk, err400, err401 } from "@/lib/apiResponse";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  const token = request.cookies.get("progress_token")?.value;
  if (!token) return err401();

  const payload = await verifyToken(token);
  if (!payload || !payload.completed) return err401();

  // Prevent abuse: only accept waitlist submissions when codes are actually exhausted
  if (!isExhausted()) {
    return err400("CODES_AVAILABLE");
  }

  let body: { email?: unknown };
  try {
    body = await request.json();
  } catch {
    return err400();
  }

  const email = body.email;
  if (
    typeof email !== "string" ||
    !EMAIL_REGEX.test(email) ||
    email.length > 254
  ) {
    return err400();
  }

  // v0 mock: log the email (v1: call email provider API)
  console.log(`[waitlist] email=${email} session=${payload.sub}`);
  trackEvent("waitlist_joined", { sessionId: payload.sub });

  return jsonOk({ success: true });
}
