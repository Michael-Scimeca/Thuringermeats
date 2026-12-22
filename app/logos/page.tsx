import type { Metadata } from "next";
import Link from "next/link";
import { Tag } from "@/components/Tag";
import s from "./page.module.css";

export const metadata: Metadata = { title: "Logo versions" };

const designs = [
  { id: "casopen", name: "50. Castle at night, open", note: "Number 46 without the circle, with the picture centered on the lettering.", width: 1940, height: 660, isNew: true },
  { id: "casring", name: "44. Castle in a ring", note: "The castle inside one ring sausage.", width: 1940, height: 660 },
  { id: "cascoil", name: "45. Castle on the coil", note: "The coil is the hill, and the castle stands on top.", width: 1940, height: 660 },
  { id: "casnight", name: "46. Castle at night", note: "Castle, moon and link on a solid disc that works alone as an icon.", width: 1940, height: 660 },
  { id: "cassign", name: "47. Castle sign", note: "A bolder castle on the solid sign with cut corners.", width: 1940, height: 660 },
  { id: "casbold", name: "48. Bold castle", note: "A simpler castle with no fine lines, for small sizes.", width: 1940, height: 660 },
  { id: "casstack", name: "49. Stacked castle", note: "Castle on top, name below. For stickers and labels.", width: 1000, height: 1000 },
  { id: "thforest", name: "34. Thuringian Forest", note: "The coil setting behind a ridge of spruces.", width: 1940, height: 660 },
  { id: "thcastle", name: "35. Castle", note: "A hilltop castle inspired by the Wartburg, standing on a link.", width: 1940, height: 660 },
  { id: "thdate", name: "36. 1404", note: "The year a bratwurst was first written down in Thuringia.", width: 1940, height: 660 },
  { id: "thstars", name: "37. Eight stars", note: "One star for each of the eight old states that formed Thuringia.", width: 1940, height: 660 },
  { id: "thheart", name: "38. Green heart", note: "Thuringia is called the green heart of Germany, so the forest grows inside one.", width: 1940, height: 660 },
  { id: "thflag", name: "39. White and red", note: "The state flag colors behind the coil.", width: 1940, height: 660 },
  { id: "thherb", name: "40. Marjoram wreath", note: "The herb that seasons a Thuringian sausage, wrapped around the coil.", width: 1940, height: 660 },
  { id: "thtrail", name: "41. Ridge trail", note: "Forest and castle standing on the sausage, like the Rennsteig trail.", width: 1940, height: 800 },
  { id: "thnight", name: "42. Forest at night", note: "The coil as a moon over the forest, on a solid sign.", width: 1940, height: 660 },
  { id: "thumlaut", name: "43. German spelling", note: "Thüringer, with two stars for the dots.", width: 1940, height: 660 },
  { id: "widetail", name: "24. Underline", note: "The tail of the coil runs out to underline the name.", width: 1940, height: 660 },
  { id: "widedate", name: "25. Date in the coil", note: "An open coil with Est. 1973 in the middle.", width: 1940, height: 660 },
  { id: "widetwin", name: "26. Two coils", note: "A coil at each end, like an old shop front.", width: 1940, height: 560 },
  { id: "widesign", name: "27. Solid sign", note: "The whole logo on a solid sign with cut corners.", width: 1940, height: 660 },
  { id: "wideherb", name: "28. Marjoram", note: "A tighter coil, with marjoram sprigs in place of the lines.", width: 1940, height: 660 },
  { id: "wideribbon", name: "29. Ribbon", note: "Meats on a solid ribbon under the name.", width: 1940, height: 660 },
  { id: "widedisc", name: "30. Coil on a disc", note: "The coil on a solid disc that works alone as an icon.", width: 1940, height: 660 },
  { id: "wideblock", name: "31. Big block", note: "Three lines stacked to the same width, with the coil on the right.", width: 1940, height: 660 },
  { id: "wideslim", name: "32. One line", note: "The slimmest one, for a website header.", width: 1940, height: 360 },
  { id: "wideknife", name: "33. Knife and fork", note: "The coil over a crossed carving knife and fork.", width: 1940, height: 660 },
  { id: "heart", name: "14. Heart", note: "Two links curled into a heart around the date." },
  { id: "roll", name: "15. In a roll", note: "A Thuringer in a roll with a line of mustard." },
  { id: "speared", name: "16. On the fork", note: "One link speared on a carving fork." },
  { id: "tag", name: "17. Hang tag", note: "A solid butcher's tag, ready to print and tie on a package." },
  { id: "fire", name: "18. Open fire", note: "A charred link over the flames, inside a ring." },
  { id: "smokehouse", name: "19. Smokehouse", note: "A half-timbered German smokehouse with a coil in the gable." },
  { id: "pretzel", name: "20. Pretzel", note: "One long sausage tied like a pretzel." },
  { id: "blade", name: "21. Cleaver blade", note: "The name cut into a single big cleaver. A wide shape for signs and headers.", width: 1800, height: 660 },
  { id: "stamp", name: "22. Stamp", note: "Three links tied with string on a postage stamp." },
  { id: "string", name: "23. String of links", note: "The name over a chain of six links. A wide shape for signs and headers.", width: 1600, height: 640 },
  { id: "crest", name: "4. Crest", note: "A shield with the name on a solid banner and a coil below." },
  { id: "ring", name: "5. Ring sausage", note: "One big ring sausage curving around the date." },
  { id: "wreath", name: "6. Link wreath", note: "A chain of ten links circling the name." },
  { id: "carving", name: "7. Knife and fork", note: "A plump link over a crossed carving knife and fork." },
  { id: "oval", name: "8. Oval label", note: "A wide oval like an old tin lid.", height: 720 },
  { id: "grill", name: "9. On the grill", note: "Three charred links on the grate, inside a solid ring." },
  { id: "diamond", name: "10. Diamond", note: "The name on a banner straight across a diamond." },
  { id: "monogram", name: "11. Big T", note: "A link wound around the T. The middle works alone as a small icon." },
  { id: "rail", name: "12. Hanging links", note: "Five links on the butcher's rail above the name." },
  { id: "wide", name: "13. Wide", note: "Coil on the left, name on the right. Made for a website header or a sign.", width: 1940, height: 660 },
  { id: "cleavers", name: "1. Coil and cleavers", note: "Today's logo with the skull swapped for a coiled Thuringer." },
  { id: "seal", name: "2. Crossed links seal", note: "Two crossed sausages with marjoram, inside a scalloped seal." },
  { id: "coil", name: "3. Coil badge", note: "One large coil over an Est. 1973 ribbon." },
];
const colors = [
  { id: "ink", name: "Black on white" },
  { id: "gold", name: "Gold on midnight" },
];

export default function Logos() {
  return (
    <main className={s.page}>
      <h1 className="display-l">Logo versions</h1>
      <p className="body-l">Fifty engraved sausage logos, each in black on white and gold on midnight. The newest comes first: number 46 without the circle.</p>
      <p><Link className={s.more} href="/shortlist">Hard to choose? See the five finalists in use</Link></p>
      {designs.map((d) => (
        <section key={d.id}>
          <h2 className="heading">{d.name} {d.isNew && <Tag>New</Tag>}</h2>
          <p>{d.note}</p>
          <div className={s.pair}>
            {colors.map((c) => (
              <figure key={c.id}>
                {/* eslint-disable-next-line @next/next/no-img-element -- static SVG, nothing to optimize */}
                <img src={`/logos/${d.id}-${c.id}.svg`} alt={`${d.name}, ${c.name.toLowerCase()}`} width={d.width ?? 1000} height={d.height ?? 1000} loading="lazy" />
                <figcaption>
                  {c.name}
                  <span>
                    <a href={`/logos/${d.id}-${c.id}.svg`} download>SVG</a>
                    <a href={`/logos/${d.id}-${c.id}.png`} download>PNG</a>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
