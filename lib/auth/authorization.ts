import type { UserRole } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth/session";
import { getStoreContext } from "@/lib/auth/tenant";

/** Roles that may be granted membership in an individual store. */
export type StoreRole = Extract<
  UserRole,
  "STORE_OWNER" | "STORE_MANAGER" | "STORE_STAFF"
>;

export type StoreAuthorization =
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
 * Resolve the signed-in user and their active membership for a store.
 * Pass the slug from a route segment, never a storeId from request input.
 * A missing/inactive store or membership returns 404 to avoid disclosing
 * whether another tenant exists. A member with an insufficient role gets 403.
 */
export async function requireStoreRole(
  storeSlug: string,
  allowedRoles: readonly StoreRole[],
): Promise<StoreAuthorization> {
  const user = await getCurrentUser();

  if (!user) {
    return { ok: false, status: 401 };
  }

  const store = await getStoreContext(user.id, storeSlug);

  if (!store) {
    return { ok: false, status: 404 };
  }

  if (!allowedRoles.includes(store.role as StoreRole)) {
    return { ok: false, status: 403 };
  }

  return { ok: true, user, store };
}
