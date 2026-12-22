import { desc } from "drizzle-orm";
import { readRestockRequests } from "@/app/api/restock/route";
import { requireOperator } from "@/lib/server/admin/session";
import { db, schema } from "@/lib/server/db";

/** Live back-office data for the Admin Console tabs (staff, customers, audit, restock, subscribers). */
export async function GET() {
  const gate = await requireOperator("workQueue");
  if ("response" in gate) return gate.response;

  const d = await db();
  const [staffRows, customerRows, auditRows, dbRestockRows, fileRestockRows, subRows, msgRows] = await Promise.all([
    d.select({
      id: schema.staff.id,
      name: schema.staff.name,
      username: schema.staff.username,
      email: schema.staff.email,
      role: schema.staff.role,
      active: schema.staff.active,
      createdAt: schema.staff.createdAt,
    }).from(schema.staff).orderBy(desc(schema.staff.createdAt)).limit(50),
    d.select({
      id: schema.customers.id,
      name: schema.customers.name,
      email: schema.customers.email,
      phone: schema.customers.phone,
      address: schema.customers.address,
      favoriteCut: schema.customers.favoriteCut,
      emailVerified: schema.customers.emailVerified,
      newsletter: schema.customers.newsletter,
      loyaltyStamps: schema.customers.loyaltyStamps,
      loyaltyRewards: schema.customers.loyaltyRewards,
      createdAt: schema.customers.createdAt,
    }).from(schema.customers).orderBy(desc(schema.customers.createdAt)).limit(100),
    d.select().from(schema.auditLog).orderBy(desc(schema.auditLog.id)).limit(100),
    d.select().from(schema.restockRequests).orderBy(desc(schema.restockRequests.createdAt)).limit(100),
    readRestockRequests(),
    d.select().from(schema.newsletterSubscribers).orderBy(desc(schema.newsletterSubscribers.createdAt)).limit(200),
    d.select({
      id: schema.messageLog.id,
      channel: schema.messageLog.channel,
      to: schema.messageLog.to,
      subject: schema.messageLog.subject,
      status: schema.messageLog.status,
      createdAt: schema.messageLog.createdAt,
    }).from(schema.messageLog).orderBy(desc(schema.messageLog.id)).limit(50),
  ]);

  const restockRows = [
    ...fileRestockRows,
    ...dbRestockRows.map((r) => ({
      id: r.id,
      productId: r.productId,
      productName: r.productId,
      customerName: "",
      email: r.email,
      phone: "",
      note: "",
      status: r.status,
      createdAt: r.createdAt,
    })),
  ];

  return Response.json(
    {
      staff: staffRows,
      customers: customerRows,
      audit: auditRows,
      restock: restockRows,
      subscribers: subRows,
      messages: msgRows,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
