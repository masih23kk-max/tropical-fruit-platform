import { NextResponse } from "next/server";
import { requireStoreRole } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { slug } = await params;
  const authorization = await requireStoreRole(slug, [
    "STORE_OWNER",
    "STORE_MANAGER",
    "STORE_STAFF",
  ]);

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
