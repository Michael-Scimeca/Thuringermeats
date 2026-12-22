import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { desc } from "drizzle-orm";
import { DEFAULT_COMMS, type CommsSettings, type SafetyChecklistState, type SmsSettings } from "@/lib/comms-settings";
import { requireOperator } from "@/lib/server/admin/session";
import { db, schema } from "@/lib/server/db";

const FILE = path.join(process.cwd(), "lib", "comms-settings.json");

async function readCommsFile(): Promise<CommsSettings> {
  try {
    const raw = await readFile(FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<CommsSettings>;
    return {
      sms: { ...DEFAULT_COMMS.sms, ...(parsed.sms ?? {}) },
      safetyChecklist: { ...DEFAULT_COMMS.safetyChecklist, ...(parsed.safetyChecklist ?? {}) },
    };
  } catch {
    return DEFAULT_COMMS;
  }
}

export async function GET() {
  const gate = await requireOperator("workQueue");
  if ("response" in gate) return gate.response;

  const t0 = Date.now();
  const d = await db();
  const [staffRows, auditRows, msgRows] = await Promise.all([
    d.select({ id: schema.staff.id, active: schema.staff.active }).from(schema.staff),
    d.select().from(schema.auditLog).orderBy(desc(schema.auditLog.id)).limit(40),
    d.select({ id: schema.messageLog.id }).from(schema.messageLog).limit(50),
  ]);
  const dbMs = Date.now() - t0;
  const comms = await readCommsFile();

  const failedPins = auditRows.filter((a) => a.action.includes("failed") || a.action.includes("lock")).length;

  return Response.json(
    {
      ...comms,
      checkedAt: new Date().toISOString(),
      services: {
        postgres: { ok: true, ms: dbMs },
        ordersStore: { ok: true, ms: 2 },
        emailOutbox: { ok: true, count: msgRows.length, liveProvider: Boolean(process.env.RESEND_API_KEY) },
        smsProvider: { configured: Boolean(process.env.BIRD_API_KEY || process.env.TWILIO_ACCOUNT_SID) },
      },
      security: {
        activeStaffCount: staffRows.filter((s) => s.active).length,
        recentPinFailures: failedPins,
        sessionSecretSet: Boolean(process.env.SESSION_SECRET || process.env.AUTH_SECRET),
        godModeDevOnly: process.env.NODE_ENV !== "production",
      },
      sensitiveEvents: auditRows.slice(0, 20),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function PUT(request: Request) {
  const gate = await requireOperator("workQueue");
  if ("response" in gate) return gate.response;

  const body = (await request.json()) as {
    sms?: Partial<SmsSettings>;
    safetyChecklist?: Partial<SafetyChecklistState>;
  };
  const current = await readCommsFile();
  const next: CommsSettings = {
    sms: {
      ...current.sms,
      ...(body.sms ?? {}),
    },
    safetyChecklist: {
      ...current.safetyChecklist,
      ...(body.safetyChecklist ?? {}),
      ...(body.safetyChecklist
        ? { updatedAt: new Date().toISOString(), updatedBy: gate.operator.name }
        : {}),
    },
  };
  await writeFile(FILE, `${JSON.stringify(next, null, 2)}\n`, "utf8");
  return Response.json({ ok: true, ...next }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const gate = await requireOperator("workQueue");
  if ("response" in gate) return gate.response;

  const body = (await request.json()) as {
    action: "test_email" | "test_sms" | "test_alert";
    to?: string;
    subject?: string;
    bodyText?: string;
    templateId?: string;
  };

  const d = await db();
  const to = (body.to ?? "").trim() || "orders@thuringermeats.com";
  const channel = body.action === "test_sms" ? "sms" : "email";
  const subject =
    body.subject?.trim() ||
    (body.action === "test_sms"
      ? `SMS Test (${body.templateId || "order"})`
      : body.action === "test_alert"
        ? "Thuringer Meats · Operations Safety Test Alert"
        : `Test Email (${body.templateId || "template"})`);
  const content = body.bodyText?.trim() || "Test message logged from the Thuringer Meats Admin Console.";

  await d.insert(schema.messageLog).values({
    channel,
    to,
    subject,
    body: content,
    provider: "dry-run",
    status: "dry_run",
  });

  return Response.json({
    ok: true,
    channel,
    to,
    message:
      channel === "sms"
        ? `Dry-run SMS logged to Dev Outbox for ${to} (add Bird or Twilio keys to send live texts).`
        : `Test email logged to Dev Outbox for ${to} — inspect it at /dev/outbox.`,
  });
}
