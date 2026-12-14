import { NextResponse } from "next/server";
import { requireStoreRole } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ slug: string }> };

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: RouteContext) {
  const { slug } = await params;
  const authorization = await requireStoreRole(slug, [
    "STORE_OWNER",
    "STORE_MANAGER",
    "STORE_STAFF",
  ]);

  if (!authorization.ok) {
    const message = authorization.status === 401
      ? "برای ادامه وارد حساب شوید."
      : authorization.status === 403
        ? "به این فروشگاه دسترسی ندارید."
        : "فروشگاه یا دسترسی موردنظر پیدا نشد.";

    return NextResponse.json(
      { error: message },
      { status: authorization.status, headers: { "Cache-Control": "no-store" } },
    );
  }

  const rawLimit = new URL(request.url).searchParams.get("limit");
  const limit = rawLimit === null ? 50 : Number(rawLimit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    return NextResponse.json({ error: "تعداد نتایج باید بین ۱ تا ۱۰۰ باشد." }, { status: 400 });
  }

  const orders = await prisma.order.findMany({
    where: { storeId: authorization.store.storeId },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      orderNumber: true,
      status: true,
      paymentStatus: true,
      deliveryMethod: true,
      scheduledFor: true,
      subtotal: true,
      discountTotal: true,
      deliveryFee: true,
      total: true,
      currency: true,
      customerNote: true,
      createdAt: true,
      updatedAt: true,
      customer: { select: { fullName: true, phone: true } },
      items: {
        select: {
          id: true,
          itemName: true,
          itemType: true,
          quantity: true,
          unit: true,
          lineTotal: true,
        },
      },
    },
  });

  return NextResponse.json(
    { orders },
    { headers: { "Cache-Control": "no-store" } },
  );
}
