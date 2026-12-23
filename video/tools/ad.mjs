// node tools/ad.mjs check [id]        lists what is wrong with one ad, or all of them
// node tools/ad.mjs render <id>       checks it, then writes out/<id>.mp4
// node tools/ad.mjs render <id> --draft   renders even with blanks still to fill in
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { holidays, hours } from "../../lib/site.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const all = readdirSync(join(root, "ads")).map((f) => f.replace(/\.json$/, ""));
const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Chicago" });
const PRICE = /^\$\d+(\.\d\d)?$/;
const UNITS = ["/LB", "EACH", "/PACK", "AND UP"];
const SLAB = /^[A-Z0-9&.,!?\- ]*$/;
// Claims nobody has confirmed with the owner yet. Remove one here once the owner says it is true.
const UNCONFIRMED = /never frozen|ground daily|fresh daily|smoked (daily|weekly|every week)|1973 (recipe|spice)|prime|choice|best in/i;

function closedOn(date) {
  const day = holidays.flatMap((h) => h.days).find((d) => d.date === date);
  if (day) return day.time === "Closed";
  return new Date(`${date}T12:00:00Z`).getUTCDay() === 0;
}

function check(id) {
  const ad = JSON.parse(readFileSync(join(root, "ads", `${id}.json`), "utf8"));
  const blanks = [], errors = [];
  const n = ad.scenes.length;
  if (n < 2 || n > 4) errors.push("use 2 to 4 scenes");
  if (!["end", "finished"].includes(ad.scenes.at(-1).type)) errors.push("the last scene must be the end card");
  let words = 0;
  ad.scenes.forEach((s, i) => {
    const at = `scene ${i + 1}: `;
    const { type, picture, qr, smoke, ...rest } = s;
    const text = Object.values(rest).flat(3).flatMap((v) => (typeof v === "object" ? Object.values(v) : [v])).join(" ");
    const count = text.split(/\s+/).filter(Boolean).length;
    words += count;
    if (type !== "end" && count > 14) errors.push(`${at}${count} words is too many to read, keep it to 14`);
    if (/\b0+\b|\bMONTH\b|DINNER NAME|ITEM NAME|details here|in a few words/i.test(text.replace(/\$0+(\.0+)?/, "$ 00"))) blanks.push(`${at}fill in the sample words, prices and dates`);
    if (UNCONFIRMED.test(text)) errors.push(`${at}"${text.match(UNCONFIRMED)[0]}" has not been confirmed by the owner`);
    if (/sunday/i.test(text) && !/closed sunday/i.test(text)) errors.push(`${at}the shop is closed on Sunday`);
    for (const slab of [s.title, s.plate, s.heading, s.seal, s.rows].flat(3).filter(Boolean))
      if (!SLAB.test(slab)) errors.push(`${at}"${slab}" has a letter or mark the headline font does not have`);
    if (s.price) {
      if (!PRICE.test(s.price.amount)) errors.push(`${at}write the price like $9.99`);
      if (!UNITS.includes(s.price.unit)) errors.push(`${at}say what the price is for: ${UNITS.join(", ")}`);
      if (ad.runs !== "dated") errors.push(`${at}an ad with a price needs an end date`);
      if (!s.note) errors.push(`${at}put the dates or the serving size under the price`);
    }
    if (ad.photosNeeded?.[picture]) blanks.push(`${at}photo needed: ${ad.photosNeeded[picture]}`);
    else if (!existsSync(join(root, "public/scenes", `${picture}.png`))) errors.push(`${at}public/scenes/${picture}.png is missing`);
  });
  const seconds = (n - 1) * 4.5 + 7.5;
  if (words > seconds * 2) errors.push(`${words} words in ${seconds} seconds, keep it to ${seconds * 2}`);
  if (ad.runs === "dated") {
    if (!ad.ends) blanks.push('set "ends" to the last day it may run, like 2027-01-09');
    else if (ad.ends < today) errors.push(`this ad ended on ${ad.ends}`);
    else if (closedOn(ad.ends)) errors.push(`the shop is closed on ${ad.ends}`);
  }
  return { blanks, errors };
}

const [cmd, id] = process.argv.slice(2);
if (id && !id.startsWith("--") && !all.includes(id)) { console.error(`No ad called ${id}. Choose from: ${all.join(", ")}`); process.exit(1); }
if (cmd === "check") {
  let bad = false;
  for (const a of id ? [id] : all) {
    const { blanks, errors } = check(a);
    bad ||= errors.length > 0;
    console.log(`${errors.length ? "FIX  " : blanks.length ? "BLANK" : "READY"} ${a}`);
    for (const e of [...errors, ...blanks]) console.log(`        ${e}`);
  }
  console.log(`Regular hours: ${hours.map((h) => `${h.days} ${h.time}`).join(", ")}`);
  process.exit(bad ? 1 : 0);
}
if (cmd === "render" && id) {
  const { blanks, errors } = check(id);
  if (errors.length || (blanks.length && !process.argv.includes("--draft"))) {
    console.error([...errors, ...blanks].join("\n"));
    process.exit(1);
  }
  const extra = process.argv.slice(4).filter((a) => a !== "--draft");
  execFileSync("npx", ["remotion", "render", "src/index.ts", id, `out/${id}.mp4`, ...extra], { cwd: root, stdio: "inherit" });
} else {
  console.error("Use: check [id], or render <id> [--draft]");
  process.exit(1);
}
