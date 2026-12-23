import { Audio } from "@remotion/media";
import { QRCodeSVG } from "qrcode.react";
import type { ReactNode } from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, PRICE, SANS, SLAB } from "./brand";
import { KnifeWipe, Plate, Seal, Smoke, Stamp, TopLine } from "./parts";
import type { Ad, Scene } from "./types";

export const SCENE = 135; // 4.5 s, 8 beats of the tune
export const END = 225; // 7.5 s, long enough to scan the code
export const adLength = (ad: Ad) => SCENE * (ad.scenes.length - 1) + END;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const out = Easing.bezier(0.16, 1, 0.3, 1);
type P<T extends Scene["type"]> = { scene: Extract<Scene, { type: T }>; start: number; needed?: string };

/** The editable picture with a slow push, or a card saying which photo is missing. */
const Picture = ({ name, start, needed, still }: { name: string; start: number; needed?: string; still?: boolean }) => {
  const f = useCurrentFrame() - start;
  if (needed) {
    return (
      <AbsoluteFill style={{ background: C.midnight }}>
        <div style={{ position: "absolute", left: 1010, right: 96, top: 150, bottom: 110, border: `4px dashed ${C.gold}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 26, textAlign: "center", padding: 60, fontFamily: SANS, color: C.cream }}>
          <div style={{ fontFamily: SLAB, fontSize: 58, color: C.goldLight }}>PHOTO NEEDED</div>
          <div style={{ fontWeight: 600, fontSize: 38, lineHeight: 1.35 }}>{needed}</div>
        </div>
      </AbsoluteFill>
    );
  }
  return <Img src={staticFile(`scenes/${name}.png`)} style={{ position: "absolute", width: "100%", height: "100%", scale: still ? 1 : interpolate(f, [-20, SCENE + 20], [1, 1.07], clamp) }} />;
};

const fit = (lines: string[], width: number, max: number) => Math.min(max, width / (Math.max(...lines.map((l) => l.length)) * 0.62));

const Product = ({ scene: s, start, needed }: P<"product">) => {
  const size = fit(s.title, 860, 172);
  const t = start + (start ? 14 : 10);
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.deep, overflow: "hidden" }}>
      <Picture name={s.picture} start={start} needed={needed} />
      {s.smoke ? <Smoke x={860} y={40} width={960} height={760} strength={1} /> : null}
      <TopLine color={C.cream} />
      <div style={{ position: "absolute", left: 96, top: s.price || s.title.length > 2 ? 200 : 300 }}>
        {s.title.map((l, i) => (
          <Stamp key={l} at={t + i * 3} size={size} color={C.goldLight} style={{ marginTop: i ? 14 : 0 }}>{l}</Stamp>
        ))}
        <div style={{ marginTop: 44 }}><Plate at={t + 19}>{s.plate}</Plate></div>
        {s.price ? (
          <div style={{ marginTop: 40, display: "flex", alignItems: "baseline", gap: 18, fontFamily: PRICE, color: C.cream, opacity: interpolate(f, [t + 28, t + 32], [0, 1], clamp), scale: interpolate(f, [t + 28, t + 38], [1.2, 1], { ...clamp, easing: out }), transformOrigin: "0% 60%" }}>
            <span style={{ fontSize: 148, lineHeight: 1 }}>{s.price.amount}</span>
            <span style={{ fontSize: 54 }}>{s.price.unit}</span>
          </div>
        ) : null}
        {s.note ? <div style={{ marginTop: 26, fontFamily: SANS, fontWeight: 800, fontSize: 42, color: C.cream, opacity: interpolate(f, [t + 38, t + 46], [0, 1], clamp) }}>{s.note}</div> : null}
      </div>
      {s.seal ? <Seal at={t + 50} words={s.seal} style={{ right: 130, bottom: 110 }} /> : null}
      {start === 0 ? <AbsoluteFill style={{ background: C.deep, opacity: interpolate(f, [0, 10], [1, 0], clamp) }} /> : null}
    </AbsoluteFill>
  );
};

/** Cut outlines, in the pixels of steer.png (1980 x 1212), placed where the steer sits in beef-chart.png. */
const CUTS = [
  { name: "BRISKET", at: 27, d: "M432 588 Q600 505 862 478 Q872 560 830 640 L818 720 L640 790 Q520 740 470 660 Z" },
  { name: "SHORT RIB", at: 45, d: "M862 478 L1090 478 Q1092 620 1050 738 L850 712 L835 640 Q872 560 862 478 Z" },
  { name: "CHUCK", at: 63, d: "M632 102 L858 112 Q884 290 862 478 Q600 505 440 580 Q470 545 500 500 Q620 330 632 102 Z" },
];

const Cuts = ({ scene: s, start }: P<"cuts">) => {
  const f = useCurrentFrame() - start;
  const land = 87;
  return (
    <AbsoluteFill style={{ background: C.cream }}>
      <Picture name={s.picture} start={start} still />
      <svg viewBox="0 0 1980 1212" style={{ position: "absolute", left: 90, top: 210, width: 1080, mixBlendMode: "multiply" }}>
        {CUTS.map((c) => <path key={c.name} d={c.d} fill={C.goldLight} opacity={interpolate(f, [c.at, c.at + 5], [0, 1], clamp)} />)}
      </svg>
      <TopLine color={C.deep} />
      <div style={{ position: "absolute", left: 1210, top: 196, width: 620 }}>
        {CUTS.map((c, i) => (
          <div key={c.name} style={{ display: "flex", alignItems: "center", gap: 26, marginBottom: 18 }}>
            <Stamp at={start + c.at} size={70} color={C.oxblood} style={{ width: 52 }}>{i + 1}</Stamp>
            <Stamp at={start + c.at} size={92} color={C.deep}>{c.name}</Stamp>
          </div>
        ))}
      </div>
      <Img src={staticFile("scenes/burger.png")} style={{ position: "absolute", left: 1290, top: 520, width: 430, opacity: interpolate(f, [land, land + 3], [0, 1], clamp), scale: interpolate(f, [land, land + 10], [1.5, 1], { ...clamp, easing: out }) }} />
      <div style={{ position: "absolute", left: 1210, top: 850 }}><Plate at={start + land + 6} size={50}>{s.plate}</Plate></div>
    </AbsoluteFill>
  );
};

const List = ({ scene: s, start, needed }: P<"list">) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.deep, overflow: "hidden" }}>
      <Picture name={s.picture} start={start} needed={needed} />
      <TopLine color={C.cream} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingTop: 40 }}>
        <Stamp at={start + 14} size={fit([s.title], 1500, 130)} color={C.goldLight} style={{ transformOrigin: "50% 50%" }}>{s.title}</Stamp>
        <div style={{ width: 1180, marginTop: 56 }}>
          {s.rows.map(([a, b], i) => (
            <div key={a} style={{ display: "flex", justifyContent: "space-between", borderTop: `3px solid ${C.gold}`, padding: "30px 8px" }}>
              <Stamp at={start + 26 + i * 9} size={92} color={C.cream}>{a}</Stamp>
              <Stamp at={start + 26 + i * 9} size={92} color={C.cream}>{b}</Stamp>
            </div>
          ))}
          <div style={{ borderTop: `3px solid ${C.gold}` }} />
        </div>
        {s.note ? <div style={{ marginTop: 34, fontFamily: SANS, fontWeight: 800, fontSize: 46, color: C.cream, opacity: interpolate(f, [start + 52, start + 60], [0, 1], clamp) }}>{s.note}</div> : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const EndCard = ({ scene: s, start }: P<"end">) => {
  const f = useCurrentFrame() - start;
  return (
    <AbsoluteFill style={{ background: C.midnight }}>
      <Picture name={s.picture} start={start} still />
      <div style={{ position: "absolute", left: 1120, right: 0, top: 0, bottom: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <Img src={staticFile("logo.svg")} style={{ width: 380, height: 380, opacity: interpolate(f, [8, 16], [0, 1], clamp), scale: interpolate(f, [8, 24], [0.9, 1], { ...clamp, easing: out }) }} />
        <Stamp at={start + 16} size={fit([s.heading], 700, 78)} color={C.goldLight} style={{ marginTop: 14, transformOrigin: "50% 50%" }}>{s.heading}</Stamp>
        {s.note ? <div style={{ marginTop: 20, fontFamily: SANS, fontWeight: 800, fontSize: 36, color: C.cream, opacity: interpolate(f, [18, 24], [0, 1], clamp) }}>{s.note}</div> : null}
        <div style={{ display: "flex", alignItems: "center", gap: 34, marginTop: 34, opacity: interpolate(f, [18, 24], [0, 1], clamp) }}>
          <div style={{ background: C.cream, padding: 24, lineHeight: 0 }}>
            <QRCodeSVG value={s.qr ?? "https://www.thuringermeats.com"} size={200} level="M" bgColor={C.cream} fgColor={C.deep} />
          </div>
          <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 34, lineHeight: 1.4, color: C.cream }}>
            624 Arthur Ave<br />Arlington Heights, IL<br />Mon-Fri 9-5, Sat 9-4<br />
            <span style={{ fontFamily: SLAB, fontWeight: 400, fontSize: 40, color: C.goldLight }}>847-253-4111</span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const render = (ad: Ad, i: number): ReactNode => {
  const scene = ad.scenes[i], start = i * SCENE, needed = ad.photosNeeded?.[scene.picture];
  switch (scene.type) {
    case "product": return <Product scene={scene} start={start} needed={needed} />;
    case "cuts": return <Cuts scene={scene} start={start} />;
    case "list": return <List scene={scene} start={start} needed={needed} />;
    case "end": return <EndCard scene={scene} start={start} />;
    case "finished": return <Picture name={scene.picture} start={start} still />;
  }
};

export const AdVideo = ({ ad }: { ad: Ad }) => {
  const f = useCurrentFrame();
  const cut = Math.min(ad.scenes.length - 1, Math.max(1, Math.round(f / SCENE)));
  return (
    <AbsoluteFill style={{ background: C.deep }}>
      <Audio src={staticFile(`score-${ad.scenes.length}.wav`)} />
      <KnifeWipe at={cut * SCENE} from={render(ad, cut - 1)} to={render(ad, cut)} />
    </AbsoluteFill>
  );
};
