import { NextResponse } from "next/server";

function baseHeaders(): Record<string, string> {
  return {
    "Cache-Control": "no-store, no-cache, must-revalidate",
    Pragma: "no-cache",
    "X-Content-Type-Options": "nosniff",
    "X-Request-Id": crypto.randomUUID(),
  };
}

export function jsonOk(body: unknown, extraHeaders?: Record<string, string>) {
  return NextResponse.json(body, { headers: { ...baseHeaders(), ...extraHeaders } });
}

export function jsonError(message: string, status: number, extraHeaders?: Record<string, string>) {
  return NextResponse.json(
    { error: message },
    { status, headers: { ...baseHeaders(), ...extraHeaders } }
  );
}

export const err400 = (msg = "INVALID_INPUT") => jsonError(msg, 400);
export const err401 = () => jsonError("UNAUTHORIZED", 401);
export const err403 = () => jsonError("FORBIDDEN", 403);
export const err500 = () => jsonError("INTERNAL_ERROR", 500);

export function err429(resetAt: number) {
  return jsonError("RATE_LIMITED", 429, {
    "Retry-After": "60",
    "X-RateLimit-Limit": "5",
    "X-RateLimit-Remaining": "0",
    "X-RateLimit-Reset": String(resetAt),
  });
}
