import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { hashPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { hasValidRequestOrigin } from "@/lib/auth/request";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

type RegisterBody = {
  storeName?: unknown;
  storeSlug?: unknown;
  displayName?: unknown;
  phone?: unknown;
  email?: unknown;
  password?: unknown;
};

const clean = (value: unknown) => typeof value === "string" ? value.trim() : "";

export async function POST(request: NextRequest) {
  if (!hasValidRequestOrigin(request)) {
    return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  }

  let body: RegisterBody;
  try {
    body = await request.json() as RegisterBody;
  } catch {
    return NextResponse.json({ error: "داده‌های ارسالی معتبر نیستند." }, { status: 400 });
  }

  const storeName = clean(body.storeName);
  const displayName = clean(body.displayName);
  const storeSlug = clean(body.storeSlug).toLowerCase();
  const phone = clean(body.phone).replace(/[\s()-]/g, "");
  const email = clean(body.email).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";

  if (storeName.length < 2 || storeName.length > 100 ||
      displayName.length < 2 || displayName.length > 100) {
    return NextResponse.json({ error: "نام فروشگاه و نام مدیر باید بین ۲ تا ۱۰۰ نویسه باشد." }, { status: 400 });
  }
  if (!/^[a-z0-9](?:[a-z0-9-]{1,78}[a-z0-9])$/.test(storeSlug)) {
    return NextResponse.json({ error: "شناسه فروشگاه باید ۳ تا ۸۰ حرف انگلیسی، عدد یا خط تیره باشد." }, { status: 400 });
  }
  if ((!phone && !email) || (phone && !/^\+?[0-9]{8,15}$/.test(phone)) ||
      (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return NextResponse.json({ error: "شماره موبایل یا ایمیل معتبر وارد کنید." }, { status: 400 });
  }
  if (password.length < 12 || password.length > 128) {
    return NextResponse.json({ error: "رمز عبور باید بین ۱۲ تا ۱۲۸ نویسه باشد." }, { status: 400 });
  }

  const passwordHash = await hashPassword(password);

  try {
    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: { phone: phone || null, email: email || null, displayName, passwordHash },
        select: { id: true },
      });
      const store = await tx.store.create({
        data: { name: storeName, slug: storeSlug },
        select: { id: true },
      });
      await tx.storeMembership.create({
        data: { userId: createdUser.id, storeId: store.id, role: "STORE_OWNER" },
      });
      return createdUser;
    });

    await createSession(user.id);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "این شماره، ایمیل یا شناسه فروشگاه قبلاً ثبت شده است." }, { status: 409 });
    }
    throw error;
  }
}
