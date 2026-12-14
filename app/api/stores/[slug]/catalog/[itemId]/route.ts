import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { requireStoreRole } from "@/lib/auth/authorization";
import { hasValidRequestOrigin } from "@/lib/auth/request";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ slug: string; itemId: string }> };
type UpdateBody = { isAvailable?: unknown; availableQty?: unknown };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  if (!hasValidRequestOrigin(request)) {
    return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  }

  const { slug, itemId } = await params;
  const authorization = await requireStoreRole(slug, ["STORE_OWNER", "STORE_MANAGER"]);

  if (!authorization.ok) {
    return NextResponse.json(
      { error: authorization.status === 401 ? "برای ادامه وارد حساب شوید." : "به این فروشگاه دسترسی ندارید." },
      { status: authorization.status },
    );
  }

  let body: UpdateBody;
  try {
    body = await request.json() as UpdateBody;
  } catch {
    return NextResponse.json({ error: "داده‌های ارسالی معتبر نیستند." }, { status: 400 });
  }

  const data: { isAvailable?: boolean; availableQty?: Prisma.Decimal } = {};
  if (body.isAvailable !== undefined) {
    if (typeof body.isAvailable !== "boolean") {
      return NextResponse.json({ error: "وضعیت سفارش‌پذیری معتبر نیست." }, { status: 400 });
    }
    data.isAvailable = body.isAvailable;
  }

  if (body.availableQty !== undefined) {
    const raw = typeof body.availableQty === "number" || typeof body.availableQty === "string"
      ? String(body.availableQty)
      : "";
    if (!/^(?:0|[1-9]\d*)(?:\.\d{1,3})?$/.test(raw)) {
      return NextResponse.json({ error: "مقدار قابل سفارش باید عددی نامنفی با حداکثر سه رقم اعشار باشد." }, { status: 400 });
    }
    data.availableQty = new Prisma.Decimal(raw);
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "هیچ تغییری برای ذخیره ارسال نشده است." }, { status: 400 });
  }

  const storeId = authorization.store.storeId;
  const result = await prisma.catalogItem.updateMany({
    where: { id: itemId, storeId },
    data,
  });

  if (result.count === 0) {
    return NextResponse.json({ error: "محصول پیدا نشد." }, { status: 404 });
  }

  const item = await prisma.catalogItem.findFirst({
    where: { id: itemId, storeId },
    select: { id: true, isAvailable: true, availableQty: true, updatedAt: true },
  });

  return NextResponse.json({ item });
}
