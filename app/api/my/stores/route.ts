import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "برای مشاهده فروشگاه‌ها وارد حساب کاربری شوید." }, {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const memberships = await prisma.storeMembership.findMany({
    where: {
      userId: user.id,
      isActive: true,
      role: { in: ["STORE_OWNER", "STORE_MANAGER"] },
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
          currency: true,
        },
      },
    },
  });

  return NextResponse.json({
    user: { displayName: user.displayName },
    stores: memberships.map(({ role, store }) => ({ ...store, role })),
  }, { headers: { "Cache-Control": "no-store" } });
}
