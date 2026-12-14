import { NextRequest, NextResponse } from "next/server";
import { destroyCurrentSession } from "@/lib/auth/session";
import { hasValidRequestOrigin } from "@/lib/auth/request";

export async function POST(request: NextRequest) {
  if (!hasValidRequestOrigin(request)) {
    return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  }

  await destroyCurrentSession();
  return NextResponse.json({ ok: true });
}
