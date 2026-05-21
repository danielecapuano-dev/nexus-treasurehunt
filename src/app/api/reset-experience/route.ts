export const runtime = "nodejs";

import { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";
import { releaseCodeForSession } from "@/lib/codeStore";
import { jsonOk } from "@/lib/apiResponse";

export async function POST(request: NextRequest) {
  const token = request.cookies.get("progress_token")?.value;

  if (token) {
    const payload = await verifyToken(token);
    if (payload) releaseCodeForSession(payload.sub);
  }

  const response = jsonOk({ success: true });
  response.cookies.set("progress_token", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });

  return response;
}
