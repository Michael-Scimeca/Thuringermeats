import { AbsoluteFill, Img, staticFile, Still } from "remotion";
import { C } from "./brand";

/** The word-free scene pictures. Rendered once into public/scenes/ by `npm run pictures`; edit the PNGs from then on. */
const wash = `linear-gradient(90deg, ${C.deep} 12%, rgba(20,22,42,.86) 40%, rgba(20,22,42,.08) 74%), linear-gradient(180deg, rgba(20,22,42,.8), transparent 22%)`;
const cover = { position: "absolute", width: "100%", height: "100%", objectFit: "cover" } as const;

const Brats = () => (
  <AbsoluteFill style={{ background: C.deep }}>
    <Img src={staticFile("brats.jpg")} style={{ ...cover, objectPosition: "50% 78%", scale: 1.04, filter: "saturate(1.35) contrast(1.08) brightness(1.06) sepia(.14)" }} />
    <AbsoluteFill style={{ background: wash }} />
  </AbsoluteFill>
);

const Smoked = () => (
  <AbsoluteFill style={{ background: `radial-gradient(circle at 68% 58%, #3a3147 0%, ${C.midnight} 34%, ${C.deep} 70%)` }}>
    <Img src={staticFile("smoked.png")} style={{ position: "absolute", width: 960, left: 896, top: 420, rotate: "-2deg", filter: "contrast(1.08) saturate(1.1) drop-shadow(0 40px 36px rgba(0,0,0,.6))" }} />
  </AbsoluteFill>
);

const BeefChart = () => (
  <AbsoluteFill style={{ background: C.cream }}>
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 50%, transparent 50%, rgba(126,90,18,.28))" }} />
    <div style={{ position: "absolute", inset: 28, border: `4px solid ${C.deep}`, outline: `2px solid ${C.gold}`, outlineOffset: -16 }} />
    <Img src={staticFile("steer.png")} style={{ position: "absolute", left: 90, top: 210, width: 1080 }} />
  </AbsoluteFill>
);

const Storefront = () => (
  <AbsoluteFill style={{ background: C.midnight }}>
    <div style={{ position: "absolute", left: 0, top: 0, width: 1120, height: 1080, overflow: "hidden" }}>
      <Img src={staticFile("storefront.jpg")} style={{ ...cover, objectPosition: "72% 50%" }} />
      <AbsoluteFill style={{ background: `linear-gradient(90deg, transparent 91%, ${C.midnight})` }} />
    </div>
  </AbsoluteFill>
);

const StorefrontDim = () => (
  <AbsoluteFill style={{ background: C.deep }}>
    <Img src={staticFile("storefront.jpg")} style={{ ...cover, objectPosition: "50% 45%" }} />
    <AbsoluteFill style={{ background: "rgba(20,22,42,.8)" }} />
  </AbsoluteFill>
);

export const PICTURES = { brats: Brats, "smoked-sausage": Smoked, "beef-chart": BeefChart, storefront: Storefront, "storefront-dim": StorefrontDim };

export const PictureStills = () => (
  <>
    {Object.entries(PICTURES).map(([id, c]) => (
      <Still key={id} id={`picture-${id}`} component={c} width={1920} height={1080} />
    ))}
  </>
);
