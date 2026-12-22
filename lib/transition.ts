import savedJson from "./transition-settings.json";

export type TransitionEasing = "butcherChop" | "power3Out" | "expoOut" | "smoothInOut" | "linear";

export type TransitionSettings = {
  enabled: boolean;
  durationMs: number;
  easing: TransitionEasing;
  /** Knife rendered size relative to viewport (0.3 – 3.5). */
  knifeScale: number;
  /** Clockwise rotation of the cleaver PNG in degrees (-180 to +180). */
  knifeRotation: number;
  /** Constant blur applied to the cleaver image in px (0 – 24). */
  knifeBlurPx: number;
  /** Dynamic velocity motion-blur peaking mid-slice in px (0 – 24). */
  motionBlurStrength: number;
  /** Peak blur applied to the outgoing old page as it is sliced away in px (0 – 20). */
  oldPageBlurPx: number;
  /** Timeline % when the old page blur begins ramping up (0 – 95). */
  oldPageBlurStartPct: number;
  /** Timeline % when the old page blur reaches full oldPageBlurPx (5 – 100). */
  oldPageBlurEndPct: number;
  /** Direction the cleaver travels in degrees from +X axis (-180 to +180; 36 = top-left to bottom-right). */
  travelAngle: number;
  /** Horizontal shift of the travel path center in % of viewport width (-50 to +50). */
  originOffsetX: number;
  /** Vertical shift of the travel path center in % of viewport height (-50 to +50). */
  originOffsetY: number;
  /** Start distance along travel axis (in viewport-diagonal units, negative = offscreen entry). */
  startOffset: number;
  /** End distance along travel axis (in viewport-diagonal units, positive = offscreen exit). */
  endOffset: number;
  /** Independent multiplier for the green clipping mask contour size (0.4 – 2.2). */
  maskScale: number;
  /** Independent rotation adjustment for the green mask edge in degrees (-45 to +45). */
  maskAngleOffset: number;
  /** Perpendicular pixel nudge along travel axis (+ shifts mask forward, - shifts back). */
  maskOffsetPx: number;
  /** Independent horizontal pixel offset for the mask (-240 to +240). */
  maskOffsetX: number;
  /** Independent vertical pixel offset for the mask (-240 to +240). */
  maskOffsetY: number;
  /** Softness/feathering of the clipped cut edge in px (0 = razor sharp, up to 40px soft wipe). */
  maskFeatherPx: number;
  /** Drop shadow opacity behind the cleaver (0 – 1). */
  shadowOpacity: number;
  /** Drop shadow blur radius in px (0 – 80). */
  shadowBlur: number;
  /** 3D camera perspective depth in px for old & new page transforms (400 – 3000). */
  pagePerspectivePx: number;
  /** Outgoing Old Page animation window start % on the 0–100 timeline (0 – 95). */
  oldPageStartPct: number;
  /** Outgoing Old Page animation window end % on the 0–100 timeline (5 – 100). */
  oldPageEndPct: number;
  /** Outgoing Old Page end X offset in px (-600 to +600). */
  oldPageX: number;
  /** Outgoing Old Page end Y offset in px (-600 to +600). */
  oldPageY: number;
  /** Outgoing Old Page end Z depth in px (-900 to +500). */
  oldPageZ: number;
  /** Outgoing Old Page end Rotate X in degrees (-45 to +45). */
  oldPageRotX: number;
  /** Outgoing Old Page end Rotate Y in degrees (-45 to +45). */
  oldPageRotY: number;
  /** Outgoing Old Page end Rotate Z in degrees (-45 to +45). */
  oldPageRotZ: number;
  /** Incoming New Page animation window start % on the 0–100 timeline (0 – 95). */
  newPageStartPct: number;
  /** Incoming New Page animation window end % on the 0–100 timeline (5 – 100). */
  newPageEndPct: number;
  /** Incoming New Page starting X offset in px (-600 to +600, settles to 0). */
  newPageX: number;
  /** Incoming New Page starting Y offset in px (-600 to +600, settles to 0). */
  newPageY: number;
  /** Incoming New Page starting Z depth in px (-900 to +500, settles to 0). */
  newPageZ: number;
  /** Incoming New Page starting Rotate X in degrees (-45 to +45, settles to 0). */
  newPageRotX: number;
  /** Incoming New Page starting Rotate Y in degrees (-45 to +45, settles to 0). */
  newPageRotY: number;
  /** Incoming New Page starting Rotate Z in degrees (-45 to +45, settles to 0). */
  newPageRotZ: number;
  /** Show the neon-green mask line and red motion path arrow for debugging. */
  showGuides: boolean;
};

export const DEFAULT_TRANSITION_SETTINGS: TransitionSettings = {
  enabled: true,
  durationMs: 950,
  easing: "butcherChop",
  knifeScale: 1.18,
  knifeRotation: 17,
  knifeBlurPx: 0,
  motionBlurStrength: 0,
  oldPageBlurPx: 0,
  oldPageBlurStartPct: 0,
  oldPageBlurEndPct: 100,
  travelAngle: 36,
  originOffsetX: 0,
  originOffsetY: 0,
  startOffset: -1.15,
  endOffset: 1.25,
  maskScale: 1,
  maskAngleOffset: 0,
  maskOffsetPx: 0,
  maskOffsetX: 0,
  maskOffsetY: 0,
  maskFeatherPx: 0,
  shadowOpacity: 0.62,
  shadowBlur: 32,
  pagePerspectivePx: 1200,
  oldPageStartPct: 0,
  oldPageEndPct: 100,
  oldPageX: 0,
  oldPageY: 0,
  oldPageZ: 0,
  oldPageRotX: 0,
  oldPageRotY: 0,
  oldPageRotZ: 0,
  newPageStartPct: 0,
  newPageEndPct: 100,
  newPageX: 0,
  newPageY: 0,
  newPageZ: 0,
  newPageRotX: 0,
  newPageRotY: 0,
  newPageRotZ: 0,
  showGuides: false,
};

export const transitionSettings: TransitionSettings = {
  ...DEFAULT_TRANSITION_SETTINGS,
  ...(savedJson as Partial<TransitionSettings>),
};

export const EASING_OPTIONS: { id: TransitionEasing; label: string }[] = [
  { id: "butcherChop", label: "Butcher Chop (Fast Slice)" },
  { id: "power3Out", label: "Power3 Out (Crisp)" },
  { id: "expoOut", label: "Expo Out (Snappy)" },
  { id: "smoothInOut", label: "Smooth In-Out" },
  { id: "linear", label: "Linear (Uniform)" },
];

export const DIRECTION_PRESETS: { label: string; travelAngle: number; knifeRotation: number }[] = [
  { label: "↘ Top-Left", travelAngle: 36, knifeRotation: 17 },
  { label: "↓ Top-Down", travelAngle: 88, knifeRotation: 35 },
  { label: "→ Left-Right", travelAngle: 8, knifeRotation: -18 },
  { label: "↙ Top-Right", travelAngle: 142, knifeRotation: -28 },
  { label: "↗ Bottom-Left", travelAngle: -36, knifeRotation: -12 },
];

export function evalEasing(t: number, easing: TransitionEasing): number {
  const x = Math.max(0, Math.min(1, t));
  switch (easing) {
    case "linear":
      return x;
    case "power3Out":
      return 1 - Math.pow(1 - x, 3);
    case "expoOut":
      return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
    case "smoothInOut":
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case "butcherChop": {
      if (x < 0.22) {
        const u = x / 0.22;
        return 0.16 * u * u;
      }
      const u = (x - 0.22) / 0.78;
      return 0.16 + 0.84 * (1 - Math.pow(1 - u, 3.2));
    }
  }
}

/**
 * Exact measured leading-edge silhouette of /public/transitions/solingen-cleaver.png (2000x2000 RGBA)
 * in normalized [0..1, 0..1] image coordinates:
 *   blade tip -> lower cutting edge -> heel corner -> inner choil/bolster curve -> underside of walnut handle.
 */
export const CLEAVER_EDGE_POINTS: readonly [number, number][] = [
  [0.197, 0.931],
  [0.25, 0.908],
  [0.3, 0.882],
  [0.35, 0.852],
  [0.4, 0.819],
  [0.45, 0.784],
  [0.5, 0.747],
  [0.55, 0.707],
  [0.6, 0.663],
  [0.65, 0.615],
  [0.7, 0.564],
  [0.725, 0.533],
  [0.714, 0.525],
  [0.69, 0.505],
  [0.667, 0.485],
  [0.647, 0.465],
  [0.631, 0.445],
  [0.618, 0.425],
  [0.611, 0.405],
  [0.608, 0.385],
  [0.612, 0.365],
  [0.627, 0.345],
  [0.653, 0.325],
  [0.683, 0.305],
  [0.712, 0.285],
  [0.738, 0.265],
  [0.76, 0.245],
  [0.78, 0.225],
  [0.805, 0.205],
  [0.868, 0.185],
];

export type CleaverGeometry = {
  cx: number;
  cy: number;
  size: number;
  rotDeg: number;
  oldPageClipPath: string;
  /** SVG <polygon points="..."> matching oldPageClipPath (used when maskFeatherPx > 0). */
  oldPageSvgPoints: string;
  greenLinePoints: string;
  arrowStart: [number, number];
  arrowEnd: [number, number];
  /** Computed live blur in px for the cleaver image (knifeBlurPx + dynamic motion blur). */
  liveKnifeBlurPx: number;
};

/**
 * Computes pixel-locked cleaver image placement AND the exact green-line clipping polygon
 * in viewport coordinates with independent mask scale, angle, X/Y offset, and 360° entry direction.
 */
export function computeCleaverGeometry(
  easedProgress: number,
  rawProgress: number,
  vw: number,
  vh: number,
  settings: TransitionSettings,
): CleaverGeometry {
  const p = Math.max(0, Math.min(1, easedProgress));
  const diag = Math.hypot(vw, vh);
  const size = Math.max(vw, vh) * 0.92 * settings.knifeScale;
  const maskSize = size * settings.maskScale;

  const travelRad = (settings.travelAngle * Math.PI) / 180;
  const dirX = Math.cos(travelRad);
  const dirY = Math.sin(travelRad);

  const originX = vw * (0.5 + settings.originOffsetX / 100);
  const originY = vh * (0.5 + settings.originOffsetY / 100);

  const dist = (settings.startOffset + (settings.endOffset - settings.startOffset) * p) * diag;
  const cx = originX + dirX * dist;
  const cy = originY + dirY * dist;

  const maskRotRad = ((settings.knifeRotation + settings.maskAngleOffset) * Math.PI) / 180;
  const cosR = Math.cos(maskRotRad);
  const sinR = Math.sin(maskRotRad);

  const toViewport = (nx: number, ny: number): [number, number] => {
    const lx = (nx - 0.5) * maskSize;
    const ly = (ny - 0.5) * maskSize;
    const rx = lx * cosR - ly * sinR;
    const ry = lx * sinR + ly * cosR;
    return [
      cx + rx + dirX * settings.maskOffsetPx + settings.maskOffsetX,
      cy + ry + dirY * settings.maskOffsetPx + settings.maskOffsetY,
    ];
  };

  const edgePts = CLEAVER_EDGE_POINTS.map(([nx, ny]) => toViewport(nx, ny));

  const p0 = edgePts[0];
  const p2 = edgePts[2];
  const leftDx = p0[0] - p2[0];
  const leftDy = p0[1] - p2[1];
  const leftLen = Math.hypot(leftDx, leftDy) || 1;
  const extDist = diag * 3.8;
  const leftFar: [number, number] = [
    p0[0] + (leftDx / leftLen) * extDist,
    p0[1] + (leftDy / leftLen) * extDist,
  ];

  const last = edgePts[edgePts.length - 1];
  const prev = edgePts[edgePts.length - 3];
  const rightDx = last[0] - prev[0];
  const rightDy = last[1] - prev[1];
  const rightLen = Math.hypot(rightDx, rightDy) || 1;
  const rightFar: [number, number] = [
    last[0] + (rightDx / rightLen) * extDist,
    last[1] + (rightDy / rightLen) * extDist,
  ];

  const fullGreenLine: [number, number][] = [leftFar, ...edgePts, rightFar];

  // Close the polygon far out ahead of the blade along the travel direction (+dirX, +dirY)
  const closeRight: [number, number] = [
    rightFar[0] + dirX * extDist,
    rightFar[1] + dirY * extDist,
  ];
  const closeLeft: [number, number] = [
    leftFar[0] + dirX * extDist,
    leftFar[1] + dirY * extDist,
  ];

  const polyPts: [number, number][] = [...fullGreenLine, closeRight, closeLeft];
  const oldPageClipPath = `polygon(${polyPts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(", ")})`;
  const oldPageSvgPoints = polyPts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const greenLinePoints = fullGreenLine.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

  const arrowStart: [number, number] = [
    originX - dirX * diag * 0.42,
    originY - dirY * diag * 0.42,
  ];
  const arrowEnd: [number, number] = [
    originX + dirX * diag * 0.42,
    originY + dirY * diag * 0.42,
  ];

  const velocityPulse = Math.sin(Math.PI * Math.max(0, Math.min(1, rawProgress)));
  const liveKnifeBlurPx = Number((settings.knifeBlurPx + settings.motionBlurStrength * velocityPulse).toFixed(2));

  return {
    cx,
    cy,
    size,
    rotDeg: settings.knifeRotation,
    oldPageClipPath,
    oldPageSvgPoints,
    greenLinePoints,
    arrowStart,
    arrowEnd,
    liveKnifeBlurPx,
  };
}
