// Mock platform API — v1: replace with real HTTP call to PLATFORM_API_URL
// Returns deterministic unique codes in format NEXUS-{nnnn}-{XXYY}

let counter = 0;

export async function generateCode(): Promise<string> {
  counter++;
  const num = String(counter).padStart(4, "0");
  const randomBytes = crypto.getRandomValues(new Uint8Array(2));
  const hex = Array.from(randomBytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
  return `NEXUS-${num}-${hex}`;
}
