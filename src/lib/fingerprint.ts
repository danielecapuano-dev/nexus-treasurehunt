// Edge-safe: uses Web Crypto API (available in Node 19+, Edge Runtime, browsers)
export async function computeFingerprint(
  ip: string,
  userAgent: string
): Promise<string> {
  const data = new TextEncoder().encode(ip + userAgent);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hex = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return hex.slice(0, 8);
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "127.0.0.1";
}
