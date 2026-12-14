import { OrderStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { requireStoreRole } from "@/lib/auth/authorization";
import { hasValidRequestOrigin } from "@/lib/auth/request";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ slug: string; orderId: string }>;
};
type UpdateBody = { status?: unknown };

export const runtime = "nodejs";

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  if (!hasValidRequestOrigin(request)) {
    return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  }

  const { slug, orderId } = await params;
  const authorization = await requireStoreRole(slug, ["STORE_OWNER", "STORE_MANAGER"]);

  if (!authorization.ok) {
    const message = authorization.status === 401
      ? "برای ادامه وارد حساب شوید."
      : authorization.status === 403
        ? "اجازه تغییر سفارش را ندارید."
        : "فروشگاه یا دسترسی موردنظر پیدا نشد.";

    return NextResponse.json({ error: message }, { status: authorization.status });
  }

  let body: UpdateBody;
  try {
    body = await request.json() as UpdateBody;
  } catch {
    return NextResponse.json({ error: "داده‌های ارسالی معتبر نیستند." }, { status: 400 });
  }

  const validStatuses = Object.values(OrderStatus) as string[];
  if (typeof body.status !== "string" || !validStatuses.includes(body.status)) {
    return NextResponse.json({ error: "وضعیت سفارش معتبر نیست." }, { status: 400 });
  }

  const storeId = authorization.store.storeId;
  const result = await prisma.order.updateMany({
    where: { id: orderId, storeId },
    data: { status: body.status as OrderStatus },
  });

  if (result.count === 0) {
    return NextResponse.json({ error: "سفارش پیدا نشد." }, { status: 404 });
  }

  const order = await prisma.order.findFirst({
    where: { id: orderId, storeId },
    select: { id: true, orderNumber: true, status: true, updatedAt: true },
  });

  return NextResponse.json(
    { order },
    { headers: { "Cache-Control": "no-store" } },
  );
}
