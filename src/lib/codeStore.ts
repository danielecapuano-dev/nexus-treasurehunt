// In-memory scarcity store (resets on server restart)
// v1: replace with Upstash Redis using same function signatures

let distributedCount = 0;
const codeBySession = new Map<string, string>();

function maxCodes(): number {
  return parseInt(process.env.MAX_CODES ?? "100", 10);
}

export function getCodeForSession(sessionId: string): string | undefined {
  return codeBySession.get(sessionId);
}

export function isExhausted(): boolean {
  return distributedCount >= maxCodes();
}

// Returns false if MAX_CODES would be exceeded (race-condition safe in single process)
export function incrementCounter(): boolean {
  distributedCount++;
  if (distributedCount > maxCodes()) {
    distributedCount--;
    return false;
  }
  return true;
}

export function decrementCounter(): void {
  distributedCount = Math.max(0, distributedCount - 1);
}

export function assignCode(sessionId: string, code: string): void {
  codeBySession.set(sessionId, code);
}

export function releaseCodeForSession(sessionId: string): void {
  if (!codeBySession.delete(sessionId)) return;
  decrementCounter();
}

export function getDistributedCount(): number {
  return distributedCount;
}
