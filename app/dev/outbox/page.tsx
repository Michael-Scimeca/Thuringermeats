import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { desc } from "drizzle-orm";
import { db, schema } from "@/lib/server/db";
import { providers } from "@/lib/server/config";
import s from "./outbox.module.css";

export const metadata: Metadata = { title: "Outbox (development)", robots: { index: false } };

/** Development only: every email and text the site has "sent", so they can be checked without real providers. */
export default function Outbox() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className={s.page}>
      <h1>Outbox</h1>
      <p className={s.lead}>
        Development only. Every email and text the site sends is listed here. Email: {providers.resend ? "Resend" : providers.sendgrid ? "SendGrid" : "test mode, nothing leaves this computer"}.
        {" "}Texts: {providers.twilio ? "Twilio" : "test mode, nothing leaves this computer"}.
      </p>
      <Suspense fallback={<p>Loading…</p>}>
        <Messages />
      </Suspense>
    </main>
  );
}

async function Messages() {
  await connection();
  const rows = await (await db()).select().from(schema.messageLog).orderBy(desc(schema.messageLog.id)).limit(100);
  if (!rows.length) return <p>Nothing sent yet.</p>;
  return (
    <ol className={s.list}>
      {rows.map((m) => (
        <li key={m.id} className={s.item} data-status={m.status}>
          <div className={s.meta}>
            <b>{m.channel === "email" ? "Email" : "Text"}</b> to {m.to}
            <span>{m.status.replace("_", " ")}{m.detail ? `: ${m.detail}` : ""}</span>
            <time>{m.createdAt.toLocaleString("en-US", { timeZone: "America/Chicago" })}</time>
          </div>
          {m.subject && <p className={s.subject}>{m.subject}</p>}
          {m.html ? (
            <details>
              <summary>Show email</summary>
              <iframe className={s.frame} sandbox="" srcDoc={m.html} title={m.subject ?? "Email"} />
            </details>
          ) : (
            <pre className={s.text}>{m.body}</pre>
          )}
        </li>
      ))}
    </ol>
  );
}
