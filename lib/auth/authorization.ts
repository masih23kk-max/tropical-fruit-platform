import type { UserRole } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth/session";
import { getStoreContext } from "@/lib/auth/tenant";

type StoreAuthorization =
  | {
      ok: true;
      user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;
      store: NonNullable<Awaited<ReturnType<typeof getStoreContext>>>;
    }
  | {
      ok: false;
      status: 401 | 403 | 404;
    };

/**
 * Resolve the signed-in user and an active membership for the requested store.
 * The store slug must come from the route, never from an untrusted body field.
 * A missing/inactive store or membership is reported as 404 to avoid disclosing
 * whether another tenant exists.
 */
export async function requireStoreRole(
  storeSlug: string,
  allowedRoles: readonly UserRole[],
): Promise<StoreAuthorization> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, status: 401 };
  }

  const store = await getStoreContext(user.id, storeSlug);
  if (!store) {
    return { ok: false, status: 404 };
  }

  if (!allowedRoles.includes(store.role)) {
    return { ok: false, status: 403 };
  }

  return { ok: true, user, store };
}
