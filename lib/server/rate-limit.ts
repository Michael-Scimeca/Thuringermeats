import "server-only";
import { eq, sql } from "drizzle-orm";
import { db, schema } from "./db";

/**
 * Counts attempts per bucket (such as "signup:<ip>") in the database, so every server shares the same
 * count (build spec section 8). Returns whether this attempt is allowed.
 */
export async function hit(bucket: string, limit: number, windowSeconds: number) {
  const d = await db();
  const now = new Date();
  const windowStart = new Date(now.getTime() - windowSeconds * 1000);
  const [row] = await d.insert(schema.rateLimits).values({ bucket, windowStart: now, count: 1 })
    .onConflictDoUpdate({
      target: schema.rateLimits.bucket,
      set: {
        count: sql`case when ${schema.rateLimits.windowStart} < ${windowStart.toISOString()} then 1 else ${schema.rateLimits.count} + 1 end`,
        windowStart: sql`case when ${schema.rateLimits.windowStart} < ${windowStart.toISOString()} then ${now.toISOString()}::timestamptz else ${schema.rateLimits.windowStart} end`,
      },
    })
    .returning();
  const lockedUntil = row.lockedUntil && row.lockedUntil > now ? row.lockedUntil : null;
  return { allowed: !lockedUntil && row.count <= limit, count: row.count, lockedUntil };
}

/** Locks a bucket, such as a username after 5 wrong PINs. */
export async function lock(bucket: string, seconds: number) {
  const until = new Date(Date.now() + seconds * 1000);
  await (await db()).insert(schema.rateLimits).values({ bucket, windowStart: new Date(), count: 0, lockedUntil: until })
    .onConflictDoUpdate({ target: schema.rateLimits.bucket, set: { lockedUntil: until } });
  return until;
}

export async function isLocked(bucket: string) {
  const [row] = await (await db()).select().from(schema.rateLimits).where(eq(schema.rateLimits.bucket, bucket)).limit(1);
  return Boolean(row?.lockedUntil && row.lockedUntil > new Date());
}

export async function reset(bucket: string) {
  await (await db()).delete(schema.rateLimits).where(eq(schema.rateLimits.bucket, bucket));
}
