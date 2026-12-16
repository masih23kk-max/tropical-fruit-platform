import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const storeRoles: UserRole[] = ["STORE_OWNER", "STORE_MANAGER", "STORE_STAFF"];

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "برای مشاهده فروشگاه‌ها وارد حساب کاربری شوید." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const memberships = await prisma.storeMembership.findMany({
    where: {
      userId: user.id,
      isActive: true,
      role: { in: storeRoles },
      store: { isActive: true },
    },
    orderBy: { createdAt: "asc" },
    select: {
      role: true,
      store: {
        select: {
          slug: true,
          name: true,
          logoUrl: true,
          primaryColor: true,
          accentColor: true,
          currency: true,
        },
      },
    },
  });

  return NextResponse.json(
    {
      stores: memberships.map(({ role, store }) => ({
        ...store,
        role,
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
