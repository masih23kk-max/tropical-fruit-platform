import { NextRequest, NextResponse } from "next/server";
import { verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { hasValidRequestOrigin } from "@/lib/auth/request";
import { prisma } from "@/lib/prisma";
import { clearLoginAttempts, consumeLoginAttempt } from "@/lib/auth/rate-limit";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!hasValidRequestOrigin(request)) {
    return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  }

  let body: { identifier?: unknown; password?: unknown };
  try {
    body = await request.json() as typeof body;
  } catch {
    return NextResponse.json({ error: "داده‌های ارسالی معتبر نیستند." }, { status: 400 });
  }

  const identifier = typeof body.identifier === "string" ? body.identifier.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!identifier || identifier.length > 254 || !password || password.length > 128) {
    return NextResponse.json({ error: "اطلاعات ورود معتبر نیست." }, { status: 400 });
  }

  if (!(await consumeLoginAttempt(identifier))) {
    return NextResponse.json(
      { error: "تعداد تلاش‌های ورود بیش از حد مجاز است. ۱۵ دقیقه دیگر دوباره امتحان کنید." },
      { status: 429, headers: { "Retry-After": "900" } },
    );
  }

  const user = await prisma.user.findFirst({
    where: { OR: [{ email: identifier }, { phone: identifier }] },
    select: { id: true, passwordHash: true },
  });

  if (!user?.passwordHash || !(await verifyPassword(password, user.passwordHash))) {
    return NextResponse.json({ error: "اطلاعات ورود صحیح نیست." }, { status: 401 });
  }

  await clearLoginAttempts(identifier);
  await createSession(user.id);
  return NextResponse.json({ ok: true });
}
