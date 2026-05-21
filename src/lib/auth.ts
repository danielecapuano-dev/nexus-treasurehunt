import { SignJWT, jwtVerify } from "jose";
import { parseStepsConfig } from "./steps";
import type { ProgressToken } from "@/types";

// Edge-safe module (jose + steps both work in Edge Runtime)

function getSecret(): Uint8Array {
  const config = parseStepsConfig();
  return new TextEncoder().encode(config.jwtSecret);
}

interface TokenPayload {
  sub: string;
  step: number;
  fp: string;
  completed?: boolean;
}

export async function signToken(payload: TokenPayload): Promise<string> {
  const config = parseStepsConfig();
  const { sub, step, fp, completed } = payload;

  const builder = new SignJWT({ step, fp, ...(completed ? { completed } : {}) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setIssuer("nexus-th")
    .setSubject(sub)
    .setJti(crypto.randomUUID())
    .setExpirationTime(`${config.jwtTtlSeconds}s`);

  return builder.sign(getSecret());
}

export async function verifyToken(
  token: string,
  expectedFp?: string
): Promise<ProgressToken | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret(), {
      issuer: "nexus-th",
    });

    const p = payload as unknown as ProgressToken;

    if (expectedFp && p.fp !== expectedFp) return null;

    return p;
  } catch {
    return null;
  }
}
