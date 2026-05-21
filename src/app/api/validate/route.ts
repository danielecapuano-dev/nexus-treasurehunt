export const runtime = "nodejs";

import { NextRequest } from "next/server";
import { verifyToken, signToken } from "@/lib/auth";
import { parseStepsConfig } from "@/lib/steps";
import { verifyPassword } from "@/lib/hash";
import { checkRateLimit } from "@/lib/ratelimit";
import { computeFingerprint, getClientIp } from "@/lib/fingerprint";
import { trackEvent } from "@/lib/posthog";
import { jsonOk, err400, err401, err429, err500 } from "@/lib/apiResponse";


export async function POST(request: NextRequest) {
  // Parse and validate body
  let body: { answer?: unknown };
  try {
    body = await request.json();
  } catch {
    return err400();
  }

  if (
    typeof body.answer !== "string" ||
    body.answer.length === 0 ||
    body.answer.length > 512
  ) {
    return err400();
  }

  const answer = body.answer.trim().toLowerCase();

  // Extract request context
  const ip = getClientIp(request);
  const ua = request.headers.get("user-agent") ?? "";
  const fp = await computeFingerprint(ip, ua);

  // Get or initialize session
  const token = request.cookies.get("progress_token")?.value;
  let currentStep = 1;
  let sessionId: string;

  if (token) {
    const payload = await verifyToken(token, fp);
    if (!payload) return err401();
    currentStep = payload.step;
    sessionId = payload.sub;
  } else {
    // Step 1 — no token yet, mint fresh session
    currentStep = 1;
    sessionId = crypto.randomUUID();
  }

  // Rate limit check
  const rl = checkRateLimit(ip, sessionId);
  if (!rl.allowed) return err429(rl.resetAt);

  // Get password hash for current step
  const config = parseStepsConfig();
  const stepConfig = config.steps.find((s) => s.id === currentStep);
  if (!stepConfig) return err500();

  // Timing-safe password check
  let isCorrect: boolean;
  try {
    isCorrect = await verifyPassword(stepConfig.passwordHash, answer);
  } catch {
    return err500();
  }

  if (!isCorrect) {
    trackEvent("attempt_failed", { step: currentStep, sessionId });
    // HTTP 200 with success:false — prevents status-code enumeration
    return jsonOk({ success: false });
  }

  // Success — determine next step
  const isLast = currentStep === config.steps.length;
  const nextStep = currentStep + 1;
  const nextPath = isLast ? "/reveal" : `/step/${nextStep}`;

  // Mint new token
  let newToken: string;
  try {
    newToken = await signToken({
      sub: sessionId,
      step: nextStep,
      fp,
      ...(isLast ? { completed: true } : {}),
    });
  } catch {
    return err500();
  }

  trackEvent("step_completed", { step: currentStep, sessionId });

  const res = jsonOk({ success: true, nextPath, nextStep });
  res.cookies.set("progress_token", newToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production", // advisor note
    sameSite: "strict",
    path: "/",
    maxAge: config.jwtTtlSeconds,
  });

  return res;
}
