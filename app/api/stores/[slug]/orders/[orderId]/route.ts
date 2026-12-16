import { OrderStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { requireStoreRole } from "@/lib/auth/authorization";
import { hasValidRequestOrigin } from "@/lib/auth/request";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ slug: string; orderId: string }> };
type UpdateBody = { status?: unknown };

export const runtime = "nodejs";

const allowedTransitions: Record<OrderStatus, readonly OrderStatus[]> = {
  NEW: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["WAITING_PREPARATION", "CANCELLED"],
  WAITING_PREPARATION: ["WASHING", "CANCELLED"],
  WASHING: ["CUTTING"],
  CUTTING: ["ARRANGING"],
  ARRANGING: ["PACKAGING"],
  PACKAGING: ["READY_FOR_PICKUP"],
  READY_FOR_PICKUP: ["OUT_FOR_DELIVERY", "DELIVERED"],
  OUT_FOR_DELIVERY: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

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
  try { body = await request.json() as UpdateBody; }
  catch { return NextResponse.json({ error: "داده‌های ارسالی معتبر نیستند." }, { status: 400 }); }

  const validStatuses = Object.values(OrderStatus) as string[];
  if (typeof body.status !== "string" || !validStatuses.includes(body.status)) {
    return NextResponse.json({ error: "وضعیت سفارش معتبر نیست." }, { status: 400 });
  }

  const storeId = authorization.store.storeId;
  const targetStatus = body.status as OrderStatus;
  const result = await prisma.$transaction(async (tx) => {
    const current = await tx.order.findFirst({
      where: { id: orderId, storeId },
      select: { id: true, status: true },
    });
    if (!current) return { kind: "missing" as const };
    if (!allowedTransitions[current.status].includes(targetStatus)) {
      return { kind: "invalid-transition" as const, currentStatus: current.status };
    }

    // Include the current status in the update predicate to prevent concurrent
    // requests from skipping or overwriting a transition.
    const updated = await tx.order.updateMany({
      where: { id: orderId, storeId, status: current.status },
      data: { status: targetStatus },
    });
    if (updated.count === 0) return { kind: "conflict" as const };

    const order = await tx.order.findFirst({
      where: { id: orderId, storeId },
      select: { id: true, orderNumber: true, status: true, updatedAt: true },
    });
    return { kind: "updated" as const, order };
  });

  if (result.kind === "missing") {
    return NextResponse.json({ error: "سفارش پیدا نشد." }, { status: 404 });
  }
  if (result.kind === "invalid-transition") {
    return NextResponse.json(
      { error: "تغییر وضعیت انتخاب‌شده با مرحله فعلی سفارش سازگار نیست.", currentStatus: result.currentStatus },
      { status: 409 },
    );
  }
  if (result.kind === "conflict") {
    return NextResponse.json({ error: "وضعیت سفارش هم‌زمان تغییر کرده است. فهرست را تازه‌سازی کنید." }, { status: 409 });
  }

  return NextResponse.json(
    { order: result.order },
    { headers: { "Cache-Control": "no-store" } },
  );
}
