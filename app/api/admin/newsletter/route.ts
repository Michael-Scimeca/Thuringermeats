import { readFile } from "node:fs/promises";
import path from "node:path";
import { desc, eq } from "drizzle-orm";
import type { ShopOrder } from "@/lib/orders";
import { audit } from "@/lib/server/admin/core";
import { requireOperator } from "@/lib/server/admin/session";
import { db, schema } from "@/lib/server/db";

const ORDERS_FILE = path.join(process.cwd(), "lib", "orders-db.json");

async function readOrders(): Promise<ShopOrder[]> {
  try {
    const raw = await readFile(ORDERS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ShopOrder[]) : [];
  } catch {
    return [];
  }
}

export interface SubscriberRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  favoriteCut: string;
  source: string;
  orderCount: number;
  createdAt: string;
  active: boolean;
}

export interface AudienceSegment {
  id: string;
  label: string;
  desc: string;
  emails: string[];
  count: number;
}

export async function GET(request: Request) {
  const gate = await requireOperator("workQueue");
  if ("response" in gate) return gate.response;

  const { searchParams } = new URL(request.url);
  const itemKeyword = (searchParams.get("item") ?? "").trim().toLowerCase();

  const d = await db();
  const [customers, rawSubs, orders] = await Promise.all([
    d
      .select({
        id: schema.customers.id,
        name: schema.customers.name,
        email: schema.customers.email,
        phone: schema.customers.phone,
        favoriteCut: schema.customers.favoriteCut,
        newsletter: schema.customers.newsletter,
        createdAt: schema.customers.createdAt,
      })
      .from(schema.customers)
      .orderBy(desc(schema.customers.createdAt)),
    d
      .select()
      .from(schema.newsletterSubscribers)
      .orderBy(desc(schema.newsletterSubscribers.createdAt)),
    readOrders(),
  ]);

  const unsubSet = new Set(
    rawSubs.filter((s) => Boolean(s.unsubscribedAt)).map((s) => s.email.toLowerCase()),
  );

  // Order stats per email
  const ordersByEmail = new Map<string, ShopOrder[]>();
  for (const o of orders) {
    if (o.status === "cancelled") continue;
    const em = (o.customer.email || "").trim().toLowerCase();
    if (!em) continue;
    const list = ordersByEmail.get(em) ?? [];
    list.push(o);
    ordersByEmail.set(em, list);
  }

  // Merge active subscribers from newsletterSubscribers + opted-in customers
  const subMap = new Map<string, SubscriberRow>();

  for (const c of customers) {
    const key = c.email.toLowerCase();
    if (!c.newsletter || unsubSet.has(key)) continue;
    const ords = ordersByEmail.get(key) ?? [];
    subMap.set(key, {
      id: c.id,
      name: c.name || key.split("@")[0],
      email: c.email,
      phone: c.phone || "",
      favoriteCut: c.favoriteCut || "",
      source: "Customer account",
      orderCount: ords.length,
      createdAt: c.createdAt.toISOString(),
      active: true,
    });
  }

  for (const sub of rawSubs) {
    const key = sub.email.toLowerCase();
    if (sub.unsubscribedAt) continue;
    const ords = ordersByEmail.get(key) ?? [];
    const existing = subMap.get(key);
    if (!existing) {
      subMap.set(key, {
        id: `sub-${key}`,
        name: key.split("@")[0].replace(/[._-]+/g, " "),
        email: sub.email,
        phone: ords[0]?.customer.phone ?? "",
        favoriteCut: "",
        source: sub.source || "Website signup",
        orderCount: ords.length,
        createdAt: sub.createdAt.toISOString(),
        active: true,
      });
    }
  }

  const subscribers = Array.from(subMap.values());
  const allEmails = subscribers.map((s) => s.email);

  // Build Order-History Audience Segments
  const collectEmails = (pred: (o: ShopOrder) => boolean) => {
    const set = new Set<string>();
    for (const o of orders) {
      if (o.status === "cancelled") continue;
      const em = (o.customer.email || "").trim().toLowerCase();
      if (!em || unsubSet.has(em)) continue;
      if (pred(o)) set.add(em);
    }
    return Array.from(set);
  };

  const repeatEmails = subscribers.filter((s) => s.orderCount >= 2).map((s) => s.email);
  const deliveryEmails = collectEmails((o) => o.mode === "delivery");
  const bigOrderEmails = collectEmails((o) => Boolean(o.bigOrder));
  const steakEmails = collectEmails((o) =>
    o.items.some((i) => /ribeye|filet|strip|t-bone|porterhouse|steak|sirloin/i.test(i.name)),
  );
  const sausageEmails = collectEmails((o) =>
    o.items.some((i) => /thuringer|brat|sausage|knackwurst|smoked|kassler/i.test(i.name)),
  );

  const segments: AudienceSegment[] = [
    {
      id: "repeat",
      label: "Repeat Shoppers (2+ Orders)",
      desc: "Loyal subscribers who have ordered at least twice.",
      emails: repeatEmails,
      count: repeatEmails.length,
    },
    {
      id: "steaks",
      label: "Prime Steak Buyers",
      desc: "Customers who ordered ribeye, filet, strip, or porterhouse cuts.",
      emails: steakEmails,
      count: steakEmails.length,
    },
    {
      id: "sausages",
      label: "Sausage & Smokehouse Buyers",
      desc: "Buyers of Smoked Thuringer, bratwurst, knackwurst, or smoked meats.",
      emails: sausageEmails,
      count: sausageEmails.length,
    },
    {
      id: "delivery",
      label: "Local Van Delivery Customers",
      desc: "Shoppers who scheduled Mon–Thu refrigerated van delivery.",
      emails: deliveryEmails,
      count: deliveryEmails.length,
    },
    {
      id: "big-orders",
      label: "Big Orders & Holiday Hosts",
      desc: "Customers who placed party, catering, or holiday roast requests.",
      emails: bigOrderEmails,
      count: bigOrderEmails.length,
    },
  ];

  if (itemKeyword) {
    const matched = collectEmails((o) =>
      o.items.some((i) => i.name.toLowerCase().includes(itemKeyword)),
    );
    segments.unshift({
      id: `item:${itemKeyword}`,
      label: `Bought "${itemKeyword}"`,
      desc: `Customers with "${itemKeyword}" in their order history (excluding unsubscribes).`,
      emails: matched,
      count: matched.length,
    });
  }

  return Response.json(
    {
      subscribers,
      totalCustomers: customers.length,
      allEmails,
      segments,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const gate = await requireOperator("workQueue");
  if ("response" in gate) return gate.response;

  const body = (await request.json().catch(() => ({}))) as {
    action?: "add_subscriber" | "remove_subscriber" | "send_test" | "send_broadcast";
    email?: string;
    source?: string;
    to?: string;
    recipients?: string[];
    segmentLabel?: string;
    subject?: string;
    headline?: string;
    bodyText?: string;
    ctaUrl?: string;
  };

  const d = await db();

  if (body.action === "add_subscriber") {
    const email = String(body.email ?? "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return Response.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    await d
      .insert(schema.newsletterSubscribers)
      .values({ email, source: body.source || "Admin added", unsubscribedAt: null })
      .onConflictDoUpdate({
        target: schema.newsletterSubscribers.email,
        set: { unsubscribedAt: null, source: body.source || "Admin added" },
      });
    await audit(gate.operator, "newsletter.subscriber_added", email);
    return Response.json({ ok: true, message: `Added ${email} to subscribers.` });
  }

  if (body.action === "remove_subscriber") {
    const email = String(body.email ?? "").trim().toLowerCase();
    if (!email) return Response.json({ error: "Missing email." }, { status: 400 });
    await d
      .insert(schema.newsletterSubscribers)
      .values({ email, source: "Unsubscribed", unsubscribedAt: new Date() })
      .onConflictDoUpdate({
        target: schema.newsletterSubscribers.email,
        set: { unsubscribedAt: new Date() },
      });
    await d
      .update(schema.customers)
      .set({ newsletter: false })
      .where(eq(schema.customers.email, email));
    await audit(gate.operator, "newsletter.unsubscribed", email);
    return Response.json({ ok: true, message: `Unsubscribed ${email}.` });
  }

  if (body.action === "send_test") {
    const to = String(body.to ?? "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to)) {
      return Response.json({ error: "Enter a valid test email address." }, { status: 400 });
    }
    const subject = String(body.subject ?? "Thuringer Meats Newsletter Test").trim();
    const content = `${body.headline ?? ""}\n\n${body.bodyText ?? ""}\n\nCTA: ${body.ctaUrl ?? ""}`.trim();
    await d.insert(schema.messageLog).values({
      channel: "email",
      to,
      subject: `[TEST] ${subject}`,
      body: content,
      provider: "dry-run",
      status: "dry_run",
      marketing: true,
    });
    return Response.json({
      ok: true,
      message: `Test campaign logged to Dev Outbox for ${to} — inspect at /dev/outbox.`,
    });
  }

  if (body.action === "send_broadcast") {
    const recipients = Array.isArray(body.recipients)
      ? Array.from(new Set(body.recipients.map((e) => e.trim().toLowerCase()).filter(Boolean)))
      : [];
    if (recipients.length === 0) {
      return Response.json({ error: "No recipients in the selected audience segment." }, { status: 400 });
    }
    const subject = String(body.subject ?? "Thuringer Meats Weekly Dispatch").trim();
    const content = `${body.headline ?? ""}\n\n${body.bodyText ?? ""}\n\nCTA: ${body.ctaUrl ?? ""}`.trim();
    for (const to of recipients) {
      await d.insert(schema.messageLog).values({
        channel: "email",
        to,
        subject,
        body: content,
        provider: "dry-run",
        status: "dry_run",
        marketing: true,
      });
    }
    await audit(gate.operator, "newsletter.broadcast_sent", body.segmentLabel || "All Subscribers", {
      count: recipients.length,
      subject,
    });
    return Response.json({
      ok: true,
      sentCount: recipients.length,
      message: `Campaign "${subject}" queued for ${recipients.length} recipient${recipients.length === 1 ? "" : "s"} in Dev Outbox.`,
    });
  }

  return Response.json({ error: "Unknown newsletter action." }, { status: 400 });
}

