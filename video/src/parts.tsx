import type { CSSProperties, ReactNode } from "react";
import { useEffect, useRef } from "react";
import { AbsoluteFill, Easing, Img, interpolate, random, staticFile, useCurrentFrame } from "remotion";
import { C, SANS, SLAB } from "./brand";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const out = Easing.bezier(0.16, 1, 0.3, 1);

/** Slab headline that lands with a small stamp. */
export const Stamp = ({ at, size, color, children, style }: { at: number; size: number; color: string; children: ReactNode; style?: CSSProperties }) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        fontFamily: SLAB, fontSize: size, lineHeight: 1, color, whiteSpace: "nowrap", transformOrigin: "0% 50%",
        opacity: interpolate(f, [at, at + 4], [0, 1], clamp),
        scale: interpolate(f, [at, at + 9], [1.22, 1], { ...clamp, easing: out }),
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Gold name plate that unrolls from the left. */
export const Plate = ({ at, size = 62, children }: { at: number; size?: number; children: ReactNode }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ clipPath: `inset(0 ${interpolate(f, [at, at + 12], [100, 0], { ...clamp, easing: out })}% 0 0)`, width: "fit-content" }}>
      <div style={{ background: C.gold, color: C.deep, fontFamily: SLAB, fontSize: size, lineHeight: 1, padding: "22px 34px", whiteSpace: "nowrap", outline: `3px solid ${C.deep}`, outlineOffset: -11 }}>
        {children}
      </div>
    </div>
  );
};

/** Round seal: a small word over a big one. */
export const Seal = ({ at, words, style }: { at: number; words: [string, string]; style: CSSProperties }) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute", width: 214, height: 214, borderRadius: "50%", background: C.oxblood, color: C.cream,
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: SLAB,
        outline: `3px solid ${C.cream}`, outlineOffset: -14,
        opacity: interpolate(f, [at, at + 3], [0, 1], clamp),
        scale: interpolate(f, [at, at + 10], [1.7, 1], { ...clamp, easing: out }),
        rotate: interpolate(f, [at, at + 10], ["-26deg", "-9deg"], { ...clamp, easing: out }),
        ...style,
      }}
    >
      <div style={{ fontSize: 33 }}>{words[0]}</div>
      <div style={{ fontSize: 62, lineHeight: 1.05 }}>{words[1]}</div>
    </div>
  );
};

/** Drifting smoke, drawn from soft puffs so every frame is repeatable. */
export const Smoke = ({ x, y, width, height, strength }: { x: number; y: number; width: number; height: number; strength: number }) => {
  const f = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement>(null);
  const S = 4; // drawn at quarter size, smoke has no fine detail
  useEffect(() => {
    const g = ref.current!.getContext("2d")!;
    const w = width / S, h = height / S;
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const life = 90 + random(`l${i}`) * 60;
      const p = ((f + 200 + random(`o${i}`) * life) % life) / life;
      const col = Math.floor(random(`c${i}`) * 4);
      const sway = Math.sin(p * 5 + col * 1.9 + f / 34) * w * 0.07 * p;
      const px = w * (0.2 + col * 0.2) + (random(`x${i}`) - 0.5) * w * 0.07 * (1 + 2 * p) + sway;
      const py = h * (1 - p * 0.95);
      const r = w * (0.025 + 0.085 * p);
      const a = strength * 0.15 * Math.sin(Math.PI * Math.min(1, p * 1.05)) ** 1.3;
      const grad = g.createRadialGradient(px, py, 0, px, py, r);
      grad.addColorStop(0, `rgba(243,235,221,${a})`);
      grad.addColorStop(1, "rgba(243,235,221,0)");
      g.fillStyle = grad;
      g.fillRect(px - r, py - r, r * 2, r * 2);
    }
  }, [f, width, height, strength]);
  return <canvas ref={ref} width={width / S} height={height / S} style={{ position: "absolute", left: x, top: y, width, height }} />;
};

/** Thin line of shop details that stays on for the whole video. */
export const TopLine = ({ color }: { color: string }) => (
  <div style={{ position: "absolute", left: 96, right: 96, top: 52, display: "flex", justifyContent: "space-between", fontFamily: SANS, fontWeight: 800, fontSize: 25, letterSpacing: 4, color }}>
    <span>ARLINGTON HEIGHTS, IL</span>
    <span>THURINGERMEATS.COM</span>
  </div>
);

const TILT = -3;
const KNIFE = { width: 3200, left: -24, pivotX: 984, maskY: 950 }; // maskY: a line inside the steel, just above the edge

/**
 * Knife wipe. The cleaver slides down the frame and the new scene shows above its edge, so the
 * blade itself hides the join. `at` is the frame when the knife is halfway down.
 */
export const KnifeWipe = ({ at, from, to }: { at: number; from: ReactNode; to: ReactNode }) => {
  const f = useCurrentFrame();
  const start = at - 18, end = at + 18;
  if (f <= start) return <AbsoluteFill>{from}</AbsoluteFill>;
  if (f >= end) return <AbsoluteFill>{to}</AbsoluteFill>;
  const y = interpolate(f, [start, end], [-190, 2110], { ...clamp, easing: Easing.bezier(0.45, 0.1, 0.55, 0.9) });
  const rise = Math.tan((TILT * Math.PI) / 180) * 960;
  return (
    <AbsoluteFill>
      {to}
      <AbsoluteFill style={{ clipPath: `polygon(0 ${y - rise}px, 1920px ${y + rise}px, 1920px 2400px, 0 2400px)` }}>{from}</AbsoluteFill>
      <Img
        src={staticFile("cleaver.png")}
        style={{
          position: "absolute", width: KNIFE.width, maxWidth: "none", left: KNIFE.left, top: y - KNIFE.maskY, rotate: `${TILT}deg`,
          transformOrigin: `${KNIFE.pivotX}px ${KNIFE.maskY}px`, filter: "drop-shadow(0 24px 34px rgba(0,0,0,.6))",
        }}
      />
    </AbsoluteFill>
  );
};
