import { NextResponse } from "next/server";
import { requireStoreRole } from "@/lib/auth/authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
  const { slug } = await params;
  const authorization = await requireStoreRole(slug, [
    "STORE_OWNER",
    "STORE_MANAGER",
  ]);

  if (!authorization.ok) {
    const message =
      authorization.status === 401
        ? "برای ادامه وارد حساب کاربری شوید."
        : authorization.status === 403
          ? "اجازه دسترسی به این بخش را ندارید."
          : "فروشگاه یا دسترسی موردنظر پیدا نشد.";

    return NextResponse.json(
      { error: message },
      {
        status: authorization.status,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  return NextResponse.json(
    {
      store: {
        slug: authorization.store.storeSlug,
        name: authorization.store.storeName,
        role: authorization.store.role,
      },
      user: {
        displayName: authorization.user.displayName,
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
