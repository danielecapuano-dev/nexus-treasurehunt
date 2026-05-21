export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { getDistributedCount } from "@/lib/codeStore";

function maxCodes(): number {
  return parseInt(process.env.MAX_CODES ?? "100", 10);
}

export async function GET() {
  const max = maxCodes();
  const distributed = getDistributedCount();
  const remaining = Math.max(0, max - distributed);
  return NextResponse.json(
    { remaining, max, exhausted: distributed >= max },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
