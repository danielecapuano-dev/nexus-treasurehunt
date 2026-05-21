import { jwtVerify } from "jose";
import { NextRequest, NextResponse } from "next/server";

let _secret: Uint8Array | null = null;

function getSecret(): Uint8Array | null {
  if (_secret) return _secret;
  const raw = process.env.STEPS_CONFIG;
  if (!raw) return null;
  try {
    const binary = atob(raw);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const config = JSON.parse(new TextDecoder().decode(bytes)) as {
      jwtSecret: string;
    };
    _secret = new TextEncoder().encode(config.jwtSecret);
    return _secret;
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const token = request.cookies.get("progress_token")?.value;
  const secret = getSecret();

  if (pathname === "/result") {
    return NextResponse.redirect(new URL("/reveal", request.url));
  }

  // Home page: no token required (entry point for step 1).
  // If the user has already completed the game, send them to /reveal.
  if (pathname === "/") {
    if (!token || !secret) return NextResponse.next();
    try {
      const result = await jwtVerify(token, secret, { issuer: "nexus-th" });
      const p = result.payload as { completed?: boolean };
      if (p.completed) {
        return NextResponse.redirect(new URL("/reveal", request.url));
      }
    } catch {
      // Invalid token — let through, the content API will handle it
    }
    return NextResponse.next();
  }

  // All other protected routes require a valid token
  if (!token || !secret) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  type TokenClaims = { step?: number; completed?: boolean };
  let payload: TokenClaims | null = null;
  try {
    const result = await jwtVerify(token, secret, { issuer: "nexus-th" });
    payload = result.payload as TokenClaims;
  } catch {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (!payload) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // /reveal requires completed: true
  if (pathname === "/reveal") {
    if (!payload.completed) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  // /step/[stepId]: completed users go back to /reveal; others need step >= stepId
  const stepMatch = pathname.match(/^\/step\/(\d+)/);
  if (stepMatch) {
    if (payload.completed) {
      return NextResponse.redirect(new URL("/reveal", request.url));
    }
    const requestedStep = parseInt(stepMatch[1], 10);
    if ((payload.step ?? 0) < requestedStep) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/step/:path*", "/reveal", "/result"],
};
