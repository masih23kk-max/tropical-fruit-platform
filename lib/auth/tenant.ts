import { prisma } from "@/lib/prisma";

export async function getStoreContext(userId: string, storeSlug: string) {
  if (!storeSlug || storeSlug.length > 80) return null;

  const store = await prisma.store.findUnique({
    where: { slug: storeSlug },
    select: { id: true, slug: true, name: true, isActive: true },
  });
  if (!store?.isActive) return null;

  const membership = await prisma.storeMembership.findUnique({
    where: { storeId_userId: { storeId: store.id, userId } },
    select: { id: true, role: true, isActive: true },
  });

  if (!membership?.isActive) return null;

  return {
    storeId: store.id,
    storeSlug: store.slug,
    storeName: store.name,
    role: membership.role,
    membershipId: membership.id,
  };
}
