import { CatalogItemType, Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { requireStoreRole } from "@/lib/auth/authorization";
import { hasValidRequestOrigin } from "@/lib/auth/request";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ slug: string }> };
const managers = ["STORE_OWNER", "STORE_MANAGER"] as const;
const viewers = ["STORE_OWNER", "STORE_MANAGER", "STORE_STAFF"] as const;

export async function GET(_request: NextRequest, { params }: RouteContext) {
  const { slug } = await params;
  const authorization = await requireStoreRole(slug, viewers);

  if (!authorization.ok) {
    return NextResponse.json(
      { error: authorization.status === 401 ? "برای ادامه وارد حساب شوید." : "به این فروشگاه دسترسی ندارید." },
      { status: authorization.status },
    );
  }

  const items = await prisma.catalogItem.findMany({
    where: { storeId: authorization.store.storeId },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      type: true,
      name: true,
      description: true,
      imageUrl: true,
      price: true,
      unit: true,
      availableQty: true,
      isAvailable: true,
      isActive: true,
      sortOrder: true,
      category: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json({ items });
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  if (!hasValidRequestOrigin(request)) {
    return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  }

  const { slug } = await params;
  const authorization = await requireStoreRole(slug, managers);
  if (!authorization.ok) {
    return NextResponse.json(
      { error: authorization.status === 401 ? "برای ادامه وارد حساب شوید." : "به این فروشگاه دسترسی ندارید." },
      { status: authorization.status },
    );
  }

  let parsed: unknown;
  try {
    parsed = await request.json();
  } catch {
    return NextResponse.json({ error: "داده‌های ارسالی معتبر نیستند." }, { status: 400 });
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return NextResponse.json({ error: "ساختار داده‌های ارسالی معتبر نیست." }, { status: 400 });
  }
  const body = parsed as Record<string, unknown>;

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : null;
  const unit = typeof body.unit === "string" ? body.unit.trim() : "piece";
  const type = body.type;
  const price = typeof body.price === "number" || typeof body.price === "string" ? Number(body.price) : NaN;
  const availableQty = body.availableQty === null || body.availableQty === undefined
    ? null
    : Number(body.availableQty);
  const categoryId = typeof body.categoryId === "string" && body.categoryId.trim()
    ? body.categoryId.trim()
    : null;

  if (
    name.length < 2 || name.length > 120 ||
    unit.length < 1 || unit.length > 24 ||
    typeof type !== "string" || !Object.values(CatalogItemType).includes(type as CatalogItemType) ||
    !Number.isFinite(price) || price < 0 || price > 1_000_000_000_000 ||
    (availableQty !== null && (!Number.isFinite(availableQty) || availableQty < 0)) ||
    (description !== null && description.length > 2000)
  ) {
    return NextResponse.json({ error: "نام، نوع، قیمت یا مقدار قابل سفارش معتبر نیست." }, { status: 400 });
  }

  if (categoryId) {
    const category = await prisma.catalogCategory.findFirst({
      where: { id: categoryId, storeId: authorization.store.storeId },
      select: { id: true },
    });
    if (!category) {
      return NextResponse.json({ error: "دسته‌بندی انتخاب‌شده معتبر نیست." }, { status: 400 });
    }
  }

  const item = await prisma.catalogItem.create({
    data: {
      storeId: authorization.store.storeId,
      categoryId,
      type: type as CatalogItemType,
      name,
      description,
      unit,
      price: new Prisma.Decimal(price),
      availableQty: availableQty === null ? null : new Prisma.Decimal(availableQty),
      isAvailable: availableQty === null || availableQty > 0,
    },
    select: {
      id: true, type: true, name: true, description: true, price: true,
      unit: true, availableQty: true, isAvailable: true, isActive: true,
    },
  });

  return NextResponse.json({ item }, { status: 201 });
}
