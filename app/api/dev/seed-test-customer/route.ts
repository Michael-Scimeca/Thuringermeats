import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { isGodModeAllowedForHost } from "@/lib/god-mode";
import { publicAccount } from "@/lib/server/auth/accounts";
import { hashPassword } from "@/lib/server/auth/password";
import { db, schema } from "@/lib/server/db";

const TEST_PASSWORD = "Butcher123!";

/**
 * Creates or resets verified fake customer & admin accounts in Postgres for local testing.
 * Strictly dev / staging only (disabled on thuringermeats.com).
 */
export async function POST() {
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host");
  if (!isGodModeAllowedForHost(host)) {
    return Response.json({ error: "Not available in production." }, { status: 404 });
  }

  const d = await db();
  const passwordHash = await hashPassword(TEST_PASSWORD);

  const testCustomerData = {
    email: "sarah@example.com",
    passwordHash,
    name: "Sarah Miller",
    username: "sarahmiller",
    phone: "(847) 555-0142",
    phoneNormalized: "8475550142",
    phoneVerifiedAt: new Date(),
    address: "714 N Belmont Ave, Arlington Heights, IL 60005",
    preferredPickupTime: "1:30 PM",
    favoriteCut: "Ribeye (Delmonico/Spencer)",
    bio: "Weekend griller and holiday prime rib regular.",
    avatar: "steer",
    emailVerified: true,
    verifyTokenHash: null,
    verifyTokenExpiry: null,
    isAdmin: false,
    newsletter: true,
    newsletterAt: new Date(),
    loyaltyStamps: 4,
    loyaltyRewards: 1,
    anonymizedAt: null,
  };

  const [existingCustomer] = await d
    .select()
    .from(schema.customers)
    .where(eq(schema.customers.email, testCustomerData.email))
    .limit(1);

  const customer = existingCustomer
    ? (
        await d
          .update(schema.customers)
          .set(testCustomerData)
          .where(eq(schema.customers.id, existingCustomer.id))
          .returning()
      )[0]!
    : (await d.insert(schema.customers).values(testCustomerData).returning())[0]!;

  const testAdminData = {
    email: "admin@thuringermeats.com",
    passwordHash,
    name: "Thuringer Butcher Admin",
    username: "thuringeradmin",
    phone: "(847) 253-4111",
    phoneNormalized: "8472534111",
    phoneVerifiedAt: new Date(),
    address: "624 Arthur Ave, Arlington Heights, IL 60005",
    avatar: "cleaver",
    emailVerified: true,
    verifyTokenHash: null,
    verifyTokenExpiry: null,
    isAdmin: true,
    anonymizedAt: null,
  };

  const [existingAdmin] = await d
    .select()
    .from(schema.customers)
    .where(eq(schema.customers.email, testAdminData.email))
    .limit(1);

  const admin = existingAdmin
    ? (
        await d
          .update(schema.customers)
          .set(testAdminData)
          .where(eq(schema.customers.id, existingAdmin.id))
          .returning()
      )[0]!
    : (await d.insert(schema.customers).values(testAdminData).returning())[0]!;

  return Response.json({
    ok: true,
    password: TEST_PASSWORD,
    customer: publicAccount(customer),
    admin: publicAccount(admin),
  });
}

