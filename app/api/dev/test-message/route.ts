import { config } from "@/lib/server/config";
import { layout, sendEmail } from "@/lib/server/email";
import { sendSms } from "@/lib/server/sms";

/** Development only: sends a sample email and text through the senders, so /dev/outbox has something to show. */
export async function POST() {
  if (process.env.NODE_ENV === "production") return new Response(null, { status: 404 });
  try {
    return await send();
  } catch (err) {
    return Response.json({ error: String(err), cause: err instanceof Error ? String(err.cause) : undefined, stack: err instanceof Error ? err.stack?.split("\n").slice(0, 8) : undefined }, { status: 500 });
  }
}

async function send() {
  const { html, text } = layout({
    title: "Test email",
    preheader: "Checking the email layout",
    blocks: [
      { p: `This is a test from the ${config.shopName} website.` },
      { rows: [["Pickup", "Tuesday, December 22, 10am"], ["Estimated total", "$64.20"]] },
      { button: { label: "View your order", url: `${config.siteUrl}/order` } },
      { note: "Everything is weighed and priced at pickup." },
    ],
  });
  const email = await sendEmail({ to: "test@example.test", subject: `Test email from ${config.shopName}`, html, text });
  const sms = await sendSms("8475550100", `Test text from ${config.shopName}.`);
  return Response.json({ email, sms });
}
