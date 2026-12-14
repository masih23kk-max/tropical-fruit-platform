import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function keyFor(identifier: string): string {
  return createHash("sha256").update(identifier.trim().toLowerCase()).digest("hex");
}

export async function consumeLoginAttempt(identifier: string): Promise<boolean> {
  const keyHash = keyFor(identifier);

  for (let retry = 0; retry < 3; retry += 1) {
    try {
      return await prisma.$transaction(async (tx) => {
        const now = new Date();
        const bucket = await tx.authRateLimit.findUnique({ where: { keyHash } });

        if (!bucket) {
          await tx.authRateLimit.create({
            data: { keyHash, windowStartedAt: now, attempts: 1 },
          });
          return true;
        }

        if (now.getTime() - bucket.windowStartedAt.getTime() >= WINDOW_MS) {
          await tx.authRateLimit.update({
            where: { keyHash },
            data: { windowStartedAt: now, attempts: 1 },
          });
          return true;
        }

        if (bucket.attempts >= MAX_ATTEMPTS) return false;

        await tx.authRateLimit.update({
          where: { keyHash },
          data: { attempts: { increment: 1 } },
        });
        return true;
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === "P2002" || error.code === "P2034") &&
        retry < 2
      ) {
        continue;
      }
      throw error;
    }
  }

  return false;
}

export async function clearLoginAttempts(identifier: string): Promise<void> {
  await prisma.authRateLimit.deleteMany({ where: { keyHash: keyFor(identifier) } });
}
