export type EmailAddressRow = {
  address: string;
  purpose: string;
  whereUsed: string;
  mailboxType: "Shared Inbox" | "Alias → orders@" | "Owner Mailbox" | "Subdomain Only";
};

export type EmailPlanStep = {
  num: string;
  title: string;
  body: string;
};

export type DnsRecordRow = {
  type: "MX" | "TXT" | "CNAME";
  host: string;
  value: string;
  purpose: string;
};

export const EMAIL_DOMAIN = "thuringermeats.com";
export const SENDING_SUBDOMAIN = "mail.thuringermeats.com";
export const MARKETING_SUBDOMAIN = "news.thuringermeats.com";

export const EMAIL_ADDRESSES: EmailAddressRow[] = [
  {
    address: "orders@thuringermeats.com",
    purpose: "Main shared inbox. Customer replies to pickup & counter order emails land here.",
    whereUsed: "Reply-To on every order & pickup-ready email",
    mailboxType: "Shared Inbox",
  },
  {
    address: "delivery@thuringermeats.com",
    purpose: "Mon–Thu refrigerated van delivery orders, town/zone questions, and route updates.",
    whereUsed: "Local Delivery page & delivery confirmation emails",
    mailboxType: "Alias → orders@",
  },
  {
    address: "bigorders@thuringermeats.com",
    purpose: "Party orders, holiday standing rib roasts, turduckens, and bulk BBQ/catering requests.",
    whereUsed: "Big Order / Event checkout & Contact page",
    mailboxType: "Alias → orders@",
  },
  {
    address: "info@thuringermeats.com",
    purpose: "General counter questions, custom cut requests, and customer support.",
    whereUsed: "Contact page, footer, and FAQ",
    mailboxType: "Alias → orders@",
  },
  {
    address: "press@thuringermeats.com",
    purpose: "Local press, interviews, photography, and Arlington Heights heritage features.",
    whereUsed: "Media & community inquiries",
    mailboxType: "Alias → orders@",
  },
  {
    address: "owner@thuringermeats.com",
    purpose: "Owner's private inbox (Wally & ownership). Owner alerts, billing, and backup super-admin.",
    whereUsed: "Never shown to customers",
    mailboxType: "Owner Mailbox",
  },
  {
    address: "noreply@mail.thuringermeats.com",
    purpose: "Automated security/auth messages nobody should answer (password reset, email verify).",
    whereUsed: "Auth emails only — never used for order emails so replies always reach orders@",
    mailboxType: "Subdomain Only",
  },
];

export const EMAIL_ROLLOUT_STEPS: EmailPlanStep[] = [
  {
    num: "01",
    title: "One shared inbox, many addresses",
    body: "Every customer-facing address (delivery@, bigorders@, info@, press@) is an alias of one shared orders@thuringermeats.com mailbox, so nothing is missed and replies go out from the right address. Staff open it from the account switcher in Gmail on the web or phone. Gmail filters and labels sort mail automatically into Pickup, Local Delivery, and Big Orders. A catch-all sends mistyped addresses to a separate label checked weekly so spam never buries real tickets.",
  },
  {
    num: "02",
    title: "Staff mailboxes only for people who email",
    body: "The shop runs on Google Workspace Business Starter (about $7 per person per month on the annual plan). Only the owner, counter managers/leads, and the shared orders@ mailbox need a license — roughly $28–$35 a month total for a single-shop team. Butchers and counter staff who never answer customer email only need their 4-digit Counter PIN.",
  },
  {
    num: "03",
    title: "Website emails stay separate from staff mail",
    body: "Transactional order emails send through Resend from a dedicated sending subdomain, mail.thuringermeats.com, so automated receipts never interfere with staff email reputation on thuringermeats.com. Every order email carries Reply-To: orders@thuringermeats.com (or delivery@ / bigorders@) with the order number and pickup window in the subject. Promotional Weekly Butcher Dispatches send from news.thuringermeats.com with a one-click unsubscribe header.",
  },
  {
    num: "04",
    title: "Protecting the domain from spoofing",
    body: "thuringermeats.com keeps a single clean SPF record authorizing Google Workspace, Google signs all staff mail with DKIM, and Resend signs mail.thuringermeats.com with its own DKIM keys. DMARC starts in monitor-only mode (p=none) for ~3 weeks to verify every legitimate sender, tightens to p=quarantine, and locks down to p=reject by week 10.",
  },
  {
    num: "05",
    title: "Onboarding and offboarding employees",
    body: "Each new employee who handles email gets a firstname@thuringermeats.com address, mandatory 2-step verification, a password-manager invite, and delegated access to orders@. When someone leaves, their 4-digit Counter PIN and Admin access are revoked first, their mailbox access is suspended, shared passwords are rotated, and their mail is transferred to a manager before the account is deleted.",
  },
  {
    num: "06",
    title: "The rules that apply",
    body: "Order confirmations, weighed-ready notices, and scale receipts are strictly transactional. Anything promotional (Weekly Butcher Dispatch) includes an honest sender, our physical postal address (624 Arthur Ave, Arlington Heights, IL 60005), and a working unsubscribe honored within 10 business days. Under Illinois law (PIPA), staff enforce 2-step verification, role-based access (Owner vs. Employee), and never forward customer email to personal accounts.",
  },
];

export const EMAIL_DNS_RECORDS: DnsRecordRow[] = [
  {
    type: "MX",
    host: "@ (thuringermeats.com)",
    value: "1 smtp.google.com",
    purpose: "Routes all incoming staff & orders@ mail to Google Workspace",
  },
  {
    type: "TXT",
    host: "@ (thuringermeats.com)",
    value: "v=spf1 include:_spf.google.com ~all",
    purpose: "Single root SPF record authorizing Google Workspace mail",
  },
  {
    type: "TXT",
    host: "google._domainkey",
    value: "v=DKIM1; k=rsa; p=<generated-in-google-admin>",
    purpose: "Cryptographically signs staff emails from @thuringermeats.com",
  },
  {
    type: "TXT",
    host: "_dmarc",
    value: "v=DMARC1; p=none; rua=mailto:owner@thuringermeats.com; adkim=s; aspf=s",
    purpose: "Phase 1 monitor-only → p=quarantine (wk 3) → p=reject (wk 10)",
  },
  {
    type: "TXT",
    host: "send.mail",
    value: "v=spf1 include:amazonses.com ~all",
    purpose: "Resend return-path SPF on mail.thuringermeats.com subdomain",
  },
  {
    type: "TXT",
    host: "resend._domainkey.mail",
    value: "p=<generated-in-resend-dashboard>",
    purpose: "Resend DKIM signing for transactional order & pickup emails",
  },
];

