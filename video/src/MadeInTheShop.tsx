import { Audio } from "@remotion/media";
import { QRCodeSVG } from "qrcode.react";
import type { ReactNode } from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, SANS, SLAB } from "./brand";
import { KnifeWipe, Plate, Seal, Smoke, Stamp, TopLine } from "./parts";

const SCENE = 135; // 4.5 s, 8 beats of the tune
export const TOTAL = SCENE * 3 + 195; // the last scene holds longer so the code can be scanned
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const out = Easing.bezier(0.16, 1, 0.3, 1);

/** Full-frame photo with a slow push, darkened on the left for the words. */
const Photo = ({ src, start, position, filter, children }: { src: string; start: number; position: string; filter?: string; children: ReactNode }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.deep, overflow: "hidden" }}>
      <Img
        src={staticFile(src)}
        style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", objectPosition: position, filter, scale: interpolate(f, [start, start + SCENE + 20], [1.04, 1.16], clamp) }}
      />
      {children}
    </AbsoluteFill>
  );
};

const Brats = () => {
  const f = useCurrentFrame();
  return (
    <Photo src="brats.jpg" start={0} position="50% 78%" filter="saturate(1.35) contrast(1.08) brightness(1.06) sepia(.14)">
      <AbsoluteFill style={{ background: `linear-gradient(90deg, ${C.deep} 12%, rgba(20,22,42,.86) 40%, rgba(20,22,42,.08) 74%), linear-gradient(180deg, rgba(20,22,42,.8), transparent 22%)` }} />
      <TopLine color={C.cream} />
      <div style={{ position: "absolute", left: 96, top: 300 }}>
        <Stamp at={10} size={172} color={C.goldLight}>MADE IN</Stamp>
        <Stamp at={13} size={172} color={C.goldLight} style={{ marginTop: 14 }}>THE SHOP</Stamp>
        <div style={{ marginTop: 44 }}><Plate at={43}>HOMEMADE BRATS</Plate></div>
      </div>
      <Seal at={64} style={{ right: 130, bottom: 110 }} />
      <AbsoluteFill style={{ background: C.deep, opacity: interpolate(f, [0, 10], [1, 0], clamp) }} />
    </Photo>
  );
};

const Smoked = () => {
  const f = useCurrentFrame() - SCENE;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 68% 58%, #3a3147 0%, ${C.midnight} 34%, ${C.deep} 70%)` }}>
      <Smoke x={860} y={40} width={960} height={760} strength={1} />
      <Img
        src={staticFile("smoked.png")}
        style={{ position: "absolute", width: 960, left: 896, top: 420, filter: "contrast(1.08) saturate(1.1) drop-shadow(0 40px 36px rgba(0,0,0,.6))", scale: interpolate(f, [0, SCENE + 20], [0.98, 1.07], clamp), rotate: interpolate(f, [0, SCENE + 20], ["-3deg", "1deg"], clamp) }}
      />
      <Smoke x={900} y={150} width={860} height={640} strength={0.5} />
      <TopLine color={C.cream} />
      <div style={{ position: "absolute", left: 96, top: 300 }}>
        <Stamp at={SCENE + 14} size={172} color={C.goldLight}>SMOKED</Stamp>
        <Stamp at={SCENE + 17} size={172} color={C.goldLight} style={{ marginTop: 14 }}>IN HOUSE</Stamp>
        <div style={{ marginTop: 44 }}><Plate at={SCENE + 33}>SMOKED SAUSAGE</Plate></div>
      </div>
    </AbsoluteFill>
  );
};

/** Cut outlines, in the pixels of steer.png (1980 x 1212). */
const CUTS = [
  { name: "BRISKET", at: 27, d: "M432 588 Q600 505 862 478 Q872 560 830 640 L818 720 L640 790 Q520 740 470 660 Z", x: 650, y: 625 },
  { name: "SHORT RIB", at: 45, d: "M862 478 L1090 478 Q1092 620 1050 738 L850 712 L835 640 Q872 560 862 478 Z", x: 966, y: 600 },
  { name: "CHUCK", at: 63, d: "M632 102 L858 112 Q884 290 862 478 Q600 505 440 580 Q470 545 500 500 Q620 330 632 102 Z", x: 735, y: 320 },
];

const TriplePlay = () => {
  const f = useCurrentFrame() - SCENE * 2;
  const land = 87;
  const k = 1080 / 1980;
  return (
    <AbsoluteFill style={{ background: C.cream }}>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 50%, transparent 50%, rgba(126,90,18,.28))" }} />
      <div style={{ position: "absolute", inset: 28, border: `4px solid ${C.deep}`, outline: `2px solid ${C.gold}`, outlineOffset: -16 }} />
      <TopLine color={C.deep} />
      <div style={{ position: "absolute", left: 90, top: 210, width: 1080, height: 1212 * k, translate: interpolate(f, [0, SCENE + 20], ["0px 0px", "-18px 0px"], clamp) }}>
        <svg viewBox="0 0 1980 1212" width="100%" height="100%" style={{ position: "absolute", overflow: "visible" }}>
          {CUTS.map((c) => (
            <path key={c.name} d={c.d} fill={C.gold} opacity={interpolate(f, [c.at, c.at + 5], [0, 0.88], clamp)} />
          ))}
        </svg>
        <Img src={staticFile("steer.png")} style={{ position: "absolute", width: "100%" }} />
      </div>
      <div style={{ position: "absolute", left: 1210, top: 196, width: 620 }}>
        {CUTS.map((c, i) => (
          <div key={c.name} style={{ display: "flex", alignItems: "center", gap: 26, marginBottom: 18 }}>
            <Stamp at={SCENE * 2 + c.at} size={70} color={C.oxblood} style={{ width: 52 }}>{i + 1}</Stamp>
            <Stamp at={SCENE * 2 + c.at} size={92} color={C.deep}>{c.name}</Stamp>
          </div>
        ))}
      </div>
      <Img
        src={staticFile("patty.png")}
        style={{ position: "absolute", left: 1290, top: 520, width: 430, opacity: interpolate(f, [land, land + 3], [0, 1], clamp), scale: interpolate(f, [land, land + 10], [1.5, 1], { ...clamp, easing: out }) }}
      />
      <div style={{ position: "absolute", left: 1210, top: 850 }}><Plate at={SCENE * 2 + land + 6} size={50}>TRIPLE PLAY BURGER</Plate></div>
    </AbsoluteFill>
  );
};

const Visit = () => {
  const f = useCurrentFrame() - SCENE * 3;
  return (
    <AbsoluteFill style={{ background: C.midnight }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1120, height: 1080, overflow: "hidden" }}>
        <Img src={staticFile("storefront.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "72% 50%", scale: interpolate(f, [0, 195], [1, 1.04], clamp) }} />
        <AbsoluteFill style={{ background: `linear-gradient(90deg, transparent 91%, ${C.midnight})` }} />
      </div>
      <div style={{ position: "absolute", left: 1120, right: 0, top: 0, bottom: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <Img src={staticFile("logo.svg")} style={{ width: 400, height: 400, opacity: interpolate(f, [8, 16], [0, 1], clamp), scale: interpolate(f, [8, 24], [0.9, 1], { ...clamp, easing: out }) }} />
        <Stamp at={SCENE * 3 + 27} size={78} color={C.goldLight} style={{ marginTop: 20, transformOrigin: "50% 50%" }}>COME SEE US</Stamp>
        <div style={{ display: "flex", alignItems: "center", gap: 34, marginTop: 38, opacity: interpolate(f, [40, 50], [0, 1], clamp) }}>
          <div style={{ background: C.cream, padding: 16, lineHeight: 0 }}>
            <QRCodeSVG value="https://www.thuringermeats.com" size={196} level="M" bgColor={C.cream} fgColor={C.deep} />
          </div>
          <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 36, lineHeight: 1.4, color: C.cream }}>
            624 Arthur Ave<br />Arlington Heights, IL<br />
            <span style={{ fontFamily: SLAB, fontWeight: 400, fontSize: 40, color: C.goldLight }}>847-253-4111</span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const MadeInTheShop = () => {
  const f = useCurrentFrame();
  const mid = SCENE * 1.5;
  return (
    <AbsoluteFill style={{ background: C.deep }}>
      <Audio src={staticFile("score.wav")} />
      {f < mid ? <KnifeWipe at={SCENE} from={<Brats />} to={<Smoked />} />
        : f < mid + SCENE ? <KnifeWipe at={SCENE * 2} from={<Smoked />} to={<TriplePlay />} />
          : <KnifeWipe at={SCENE * 3} from={<TriplePlay />} to={<Visit />} />}
    </AbsoluteFill>
  );
};
