"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  computeCleaverGeometry,
  DEFAULT_TRANSITION_SETTINGS,
  DIRECTION_PRESETS,
  EASING_OPTIONS,
  evalEasing,
  type TransitionEasing,
  type TransitionSettings,
} from "@/lib/transition";
import s from "./KnifeTransition.module.css";

type OldPagePreviewSkin = "cream" | "midnight" | "clone";

type CapturedSnapshot = {
  html: string;
  scrollY: number;
  headerHeight: number;
  bgColor: string;
};

function captureCurrentPage(): CapturedSnapshot {
  const header = document.querySelector<HTMLElement>("body > header, header.tm-head");
  const main = document.querySelector("main");
  const footer = document.querySelector("footer");
  const bg = window.getComputedStyle(document.body).backgroundColor || "#14162a";
  const parts: string[] = [];
  if (main) parts.push(main.outerHTML);
  if (footer) parts.push(footer.outerHTML);
  return {
    html: parts.join(""),
    scrollY: window.scrollY,
    headerHeight: header ? Math.round(header.getBoundingClientRect().height) : 0,
    bgColor: bg,
  };
}

export function KnifeTransition({
  saved,
  showStudio = false,
}: {
  saved: TransitionSettings;
  showStudio?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname() || "/";

  const [settings, setSettings] = useState<TransitionSettings>(saved);
  const [studioOpen, setStudioOpen] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  // Viewport tracking
  const [vp, setVp] = useState({ w: 1440, h: 900 });
  useEffect(() => {
    const sync = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    sync();
    window.addEventListener("resize", sync, { passive: true });
    return () => window.removeEventListener("resize", sync);
  }, []);

  // Preload the cleaver PNG once so real transitions never flicker
  useEffect(() => {
    const img = new window.Image();
    img.src = "/transitions/solingen-cleaver.png";
  }, []);

  // Transition / Scrub state
  const [mode, setMode] = useState<"idle" | "nav" | "scrub">("idle");
  const [progress, setProgress] = useState(0); // raw linear 0..1
  const [isPlaying, setIsPlaying] = useState(false);
  const [playDir, setPlayDir] = useState<1 | -1>(1);
  const [loop, setLoop] = useState(false);
  const [previewSkin, setPreviewSkin] = useState<OldPagePreviewSkin>("cream");
  const [snapshot, setSnapshot] = useState<CapturedSnapshot | null>(null);

  const settingsRef = useRef(settings);
  const modeRef = useRef(mode);
  const rafRef = useRef(0);
  const navStartTimerRef = useRef(0);
  const pendingPathRef = useRef<string | null>(null);
  const progressRef = useRef(0);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  const stopAnim = useCallback(() => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (navStartTimerRef.current) {
      window.clearTimeout(navStartTimerRef.current);
      navStartTimerRef.current = 0;
    }
  }, []);

  // Run the slice animation for real navigation (0 -> 1 then close)
  const beginNavSlice = useCallback(() => {
    stopAnim();
    const startTs = performance.now();
    const duration = settingsRef.current.durationMs;

    const tick = (now: number) => {
      const elapsed = now - startTs;
      const raw = Math.min(1, elapsed / duration);
      progressRef.current = raw;
      setProgress(raw);
      if (raw < 1) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = 0;
        pendingPathRef.current = null;
        setMode("idle");
        setSnapshot(null);
      }
    };
    rafRef.current = window.requestAnimationFrame(tick);
  }, [stopAnim]);

  // Trigger a real Next.js navigation wrapped in the cleaver slice
  const sliceNavigate = useCallback(
    (href: string) => {
      stopAnim();
      setIsPlaying(false);
      const snap = captureCurrentPage();
      setSnapshot(snap);
      progressRef.current = 0;
      setProgress(0);
      setMode("nav");

      const targetPath = href.split(/[?#]/)[0] || "/";
      pendingPathRef.current = targetPath;
      router.push(href);

      // Start slicing once Next.js swaps pathname or after 140ms max fallback so it feels instant
      navStartTimerRef.current = window.setTimeout(() => {
        if (modeRef.current === "nav") beginNavSlice();
      }, 140);
    },
    [router, stopAnim, beginNavSlice],
  );

  // When pathname actually changes during a pending nav, kick off the slice immediately
  useEffect(() => {
    if (modeRef.current === "nav" && pendingPathRef.current && pathname === pendingPathRef.current) {
      pendingPathRef.current = null;
      beginNavSlice();
    }
  }, [pathname, beginNavSlice]);

  // Intercept internal link clicks when enabled
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!settingsRef.current.enabled) return;
      if (modeRef.current === "scrub") return;
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href") || "";
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) return;

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.origin);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;

      e.preventDefault();
      sliceNavigate(`${url.pathname}${url.search}${url.hash}`);
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [sliceNavigate]);

  // Scrub playback loop
  useEffect(() => {
    if (mode !== "scrub" || !isPlaying) return;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = now - lastTs;
      lastTs = now;
      const dur = Math.max(200, settingsRef.current.durationMs);
      let next = progressRef.current + (dt / dur) * playDir;

      if (playDir === 1 && next >= 1) {
        if (loop) {
          next = 0;
        } else {
          next = 1;
          progressRef.current = 1;
          setProgress(1);
          setIsPlaying(false);
          return;
        }
      } else if (playDir === -1 && next <= 0) {
        if (loop) {
          next = 1;
        } else {
          next = 0;
          progressRef.current = 0;
          setProgress(0);
          setIsPlaying(false);
          return;
        }
      }

      progressRef.current = next;
      setProgress(next);
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [mode, isPlaying, playDir, loop]);

  useEffect(() => () => stopAnim(), [stopAnim]);

  function enterScrubAt(val: number) {
    stopAnim();
    setIsPlaying(false);
    if (mode !== "scrub" && previewSkin === "clone") {
      setSnapshot(captureCurrentPage());
    }
    setMode("scrub");
    progressRef.current = val;
    setProgress(val);
  }

  function startScrubPlay(dir: 1 | -1) {
    stopAnim();
    if (mode !== "scrub" && previewSkin === "clone") {
      setSnapshot(captureCurrentPage());
    }
    setMode("scrub");
    if (dir === 1 && progressRef.current >= 0.99) {
      progressRef.current = 0;
      setProgress(0);
    } else if (dir === -1 && progressRef.current <= 0.01) {
      progressRef.current = 1;
      setProgress(1);
    }
    setPlayDir(dir);
    setIsPlaying(true);
  }

  function exitScrub() {
    stopAnim();
    setIsPlaying(false);
    setMode("idle");
    setSnapshot(null);
  }

  function updateSetting<K extends keyof TransitionSettings>(key: K, value: TransitionSettings[K]) {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setSaveMsg("");
  }

  async function saveSettings() {
    setSaveMsg("Saving…");
    try {
      const res = await fetch("/api/transition-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!res.ok) throw new Error();
      setSaveMsg("Saved to lib/transition-settings.json");
    } catch {
      setSaveMsg("Could not save (dev server only).");
    }
  }

  const easedProgress = useMemo(() => {
    // In manual scrub while paused, show exact linear position OR eased position — eased matches real playback!
    return evalEasing(progress, settings.easing);
  }, [progress, settings.easing]);

  const geom = useMemo(
    () => computeCleaverGeometry(easedProgress, progress, vp.w, vp.h, settings),
    [easedProgress, progress, vp.w, vp.h, settings],
  );

  // Helper: map raw timeline progress (0..1) into an animation window [startPct..endPct] with easing
  const evalWindowProgress = (startPct: number, endPct: number) => {
    const s0 = Math.max(0, Math.min(0.99, startPct / 100));
    const e0 = Math.max(s0 + 0.01, Math.min(1, endPct / 100));
    const localRaw = Math.max(0, Math.min(1, (progress - s0) / (e0 - s0)));
    return evalEasing(localRaw, settings.easing);
  };

  const isNavSnapshot = mode === "nav" || (mode === "scrub" && previewSkin === "clone" && Boolean(snapshot));
  const useFeatherMask = settings.maskFeatherPx > 0;
  const oldBlurT = evalWindowProgress(settings.oldPageBlurStartPct, settings.oldPageBlurEndPct);
  const liveOldPageBlurPx = Number((settings.oldPageBlurPx * oldBlurT).toFixed(2));
  const oldPageStyle: React.CSSProperties = {
    ...(useFeatherMask
      ? { mask: "url(#tmCleaverFeatherMask)", WebkitMask: "url(#tmCleaverFeatherMask)" }
      : { clipPath: geom.oldPageClipPath }),
    ...(liveOldPageBlurPx > 0 ? { filter: `blur(${liveOldPageBlurPx}px)` } : {}),
  };

  // Old Page 3D motion: stays at 0 until oldPageStartPct, then eases to target pose by oldPageEndPct
  const oldPageT = evalWindowProgress(settings.oldPageStartPct, settings.oldPageEndPct);
  const hasOldPage3d =
    settings.oldPageX !== 0 ||
    settings.oldPageY !== 0 ||
    settings.oldPageZ !== 0 ||
    settings.oldPageRotX !== 0 ||
    settings.oldPageRotY !== 0 ||
    settings.oldPageRotZ !== 0;

  const oldPageTransform = hasOldPage3d
    ? `perspective(${settings.pagePerspectivePx}px) translate3d(${(settings.oldPageX * oldPageT).toFixed(1)}px, ${(settings.oldPageY * oldPageT).toFixed(1)}px, ${(settings.oldPageZ * oldPageT).toFixed(1)}px) rotateX(${(settings.oldPageRotX * oldPageT).toFixed(2)}deg) rotateY(${(settings.oldPageRotY * oldPageT).toFixed(2)}deg) rotateZ(${(settings.oldPageRotZ * oldPageT).toFixed(2)}deg)`
    : undefined;

  // New Page 3D motion: waits at starting pose until newPageStartPct, then eases to flat (0) by newPageEndPct
  const newPageT = evalWindowProgress(settings.newPageStartPct, settings.newPageEndPct);
  const hasNewPage3d =
    settings.newPageX !== 0 ||
    settings.newPageY !== 0 ||
    settings.newPageZ !== 0 ||
    settings.newPageRotX !== 0 ||
    settings.newPageRotY !== 0 ||
    settings.newPageRotZ !== 0;

  useEffect(() => {
    const targets = Array.from(document.querySelectorAll<HTMLElement>("body > main, body > footer"));
    if (targets.length === 0) return;

    if (mode === "idle" || !hasNewPage3d) {
      for (const el of targets) {
        el.style.transform = "";
        el.style.transformOrigin = "";
        el.style.willChange = "";
      }
      return;
    }

    const inv = Math.max(0, 1 - newPageT);
    const tf = `perspective(${settings.pagePerspectivePx}px) translate3d(${(settings.newPageX * inv).toFixed(1)}px, ${(settings.newPageY * inv).toFixed(1)}px, ${(settings.newPageZ * inv).toFixed(1)}px) rotateX(${(settings.newPageRotX * inv).toFixed(2)}deg) rotateY(${(settings.newPageRotY * inv).toFixed(2)}deg) rotateZ(${(settings.newPageRotZ * inv).toFixed(2)}deg)`;

    for (const el of targets) {
      el.style.transform = tf;
      el.style.transformOrigin = "center 40vh";
      el.style.willChange = "transform";
    }
  }, [
    mode,
    newPageT,
    hasNewPage3d,
    settings.pagePerspectivePx,
    settings.newPageX,
    settings.newPageY,
    settings.newPageZ,
    settings.newPageRotX,
    settings.newPageRotY,
    settings.newPageRotZ,
  ]);

  useEffect(() => {
    return () => {
      for (const el of document.querySelectorAll<HTMLElement>("body > main, body > footer")) {
        el.style.transform = "";
        el.style.transformOrigin = "";
        el.style.willChange = "";
      }
    };
  }, []);

  const cleaverFilter = [
    geom.liveKnifeBlurPx > 0 ? `blur(${geom.liveKnifeBlurPx}px)` : "",
    `drop-shadow(0 18px ${settings.shadowBlur}px rgba(0, 0, 0, ${settings.shadowOpacity}))`,
  ]
    .filter(Boolean)
    .join(" ");

  const isOverlayVisible = mode !== "idle";

  return (
    <>
      {/* ── FULLSCREEN CLEAVER SLICE OVERLAY ── */}
      {isOverlayVisible && (
        <div className={s.stage} aria-hidden="true">
          {/* Optional SVG Feathered Mask Definition when Mask Feather > 0 */}
          {useFeatherMask && (
            <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
              <defs>
                <filter id="tmMaskBlur" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation={settings.maskFeatherPx} />
                </filter>
                <mask id="tmCleaverFeatherMask" maskUnits="userSpaceOnUse" x="0" y="0" width={vp.w} height={vp.h}>
                  <rect width={vp.w} height={vp.h} fill="black" />
                  <polygon points={geom.oldPageSvgPoints} fill="white" filter="url(#tmMaskBlur)" />
                </mask>
              </defs>
            </svg>
          )}

          {/* Layer 1: OLD PAGE clipped strictly ahead of the green knife edge */}
          <div className={s.oldPageMask} style={oldPageStyle}>
            <div className={s.oldPageTransform} style={oldPageTransform ? { transform: oldPageTransform } : undefined}>
              {isNavSnapshot ? (
                <div
                  className={s.snapshotClip}
                  style={{ top: `${snapshot?.headerHeight ?? 0}px` }}
                >
                  <div
                    className={s.snapshotWrap}
                    style={{
                      backgroundColor: snapshot?.bgColor || "#14162a",
                      transform: `translateY(-${snapshot?.scrollY ?? 0}px)`,
                    }}
                    dangerouslySetInnerHTML={{ __html: snapshot?.html || "" }}
                  />
                </div>
              ) : previewSkin === "cream" ? (
                <div className={s.mockOldCream}>
                  <div className={s.mockOldInner}>
                    <span className={s.mockBadge}>OLD PAGE · SLICED AWAY BY CLEAVER</span>
                    <p className={s.mockTitle}>THURINGER MEATS · EST. 1973</p>
                    <p className={s.mockSub}>
                      Everything ahead of the Solingen blade&apos;s green mask edge stays visible as the outgoing page;
                      everything behind the blade reveals the incoming page live underneath.
                    </p>
                    <div className={s.mockGrid}>
                      <div><strong>USDA Prime Ribeye</strong><span>Hand-cut 1.5&quot; thick</span></div>
                      <div><strong>Smoked Thuringer</strong><span>600-year Thüringen spice blend</span></div>
                      <div><strong>624 Arthur Ave</strong><span>Arlington Heights, IL 60005</span></div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className={s.mockOldDark}>
                  <div className={s.mockOldInner}>
                    <span className={s.mockBadgeDark}>OUTGOING PAGE · MIDNIGHT NAVY</span>
                    <p className={s.mockTitleDark}>OLD VIEW BEING SLICED AWAY</p>
                    <p className={s.mockSubDark}>
                      Drag the scrub slider in the Knife FX panel to inspect how the mask follows the cutting edge, heel,
                      bolster curve, and walnut handle.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Layer 2: THE SOLINGEN CLEAVER PNG riding pixel-locked on top of the cut */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/transitions/solingen-cleaver.png"
            alt=""
            className={s.cleaverImg}
            style={{
              width: `${geom.size}px`,
              height: `${geom.size}px`,
              left: `${geom.cx}px`,
              top: `${geom.cy}px`,
              transform: `translate(-50%, -50%) rotate(${geom.rotDeg}deg)`,
              filter: cleaverFilter,
            }}
          />

          {/* Layer 3: Optional Debug Guides (Neon Green Mask Contour + Red Motion Arrow) */}
          {settings.showGuides && (
            <svg className={s.guidesSvg} viewBox={`0 0 ${vp.w} ${vp.h}`} preserveAspectRatio="none">
              <defs>
                <marker id="tmRedArrowHead" markerWidth="10" markerHeight="10" refX="7" refY="3.5" orient="auto">
                  <polygon points="0 0, 10 3.5, 0 7" fill="#ff2432" />
                </marker>
              </defs>
              {/* Green clipping mask contour */}
              <polyline
                points={geom.greenLinePoints}
                fill="none"
                stroke="#39ff14"
                strokeWidth="4"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {/* Red motion path arrow */}
              <line
                x1={geom.arrowStart[0]}
                y1={geom.arrowStart[1]}
                x2={geom.arrowEnd[0]}
                y2={geom.arrowEnd[1]}
                stroke="#ff2432"
                strokeWidth="5"
                strokeDasharray="14 8"
                markerEnd="url(#tmRedArrowHead)"
              />
            </svg>
          )}
        </div>
      )}

      {/* ── FLOATING KNIFE TRANSITION STUDIO + SCRUB CONTROLS ── */}
      {showStudio && !studioOpen && (
        <button
          type="button"
          className={`tm-tune-open ${s.openBtn}`}
          data-active={mode !== "idle" || undefined}
          onClick={() => setStudioOpen(true)}
        >
          🔪 Knife FX
        </button>
      )}

      {showStudio && studioOpen && (
        <aside className={`tm-tune tm-tune-left ${s.studioPanel}`} aria-label="Cleaver page transition controls">
          <header>
            <h2>🔪 Cleaver Transition</h2>
            <button type="button" onClick={() => setStudioOpen(false)}>Close</button>
          </header>

          {/* SCRUB TIMELINE */}
          <fieldset className={s.scrubField}>
            <legend>Scrub Timeline ({Math.round(progress * 100)}%)</legend>
            <input
              type="range"
              min={0}
              max={1}
              step={0.002}
              value={progress}
              aria-label="Scrub knife transition progress"
              onChange={(e) => enterScrubAt(Number(e.target.value))}
            />
            <div className={s.transportRow}>
              <button
                type="button"
                className={s.tBtnPrimary}
                onClick={() => (isPlaying && playDir === 1 ? setIsPlaying(false) : startScrubPlay(1))}
              >
                {isPlaying && playDir === 1 ? "⏸ Pause" : "▶ Play"}
              </button>
              <button
                type="button"
                className={s.tBtn}
                onClick={() => (isPlaying && playDir === -1 ? setIsPlaying(false) : startScrubPlay(-1))}
              >
                {isPlaying && playDir === -1 ? "⏸" : "◀ Rev"}
              </button>
              <button
                type="button"
                className={s.tBtn}
                data-active={loop || undefined}
                onClick={() => setLoop((v) => !v)}
              >
                🔁 Loop
              </button>
              <button type="button" className={s.tBtn} onClick={exitScrub}>
                Hide
              </button>
            </div>

            <div className={s.stopsRow}>
              {[0, 0.25, 0.45, 0.65, 1].map((pt) => (
                <button
                  key={pt}
                  type="button"
                  className={s.stopBtn}
                  onClick={() => enterScrubAt(pt)}
                >
                  {Math.round(pt * 100)}%
                </button>
              ))}
            </div>

            <div className={s.skinRow}>
              <span>Scrub Old Page:</span>
              <div className="tm-tune-seg">
                <button
                  type="button"
                  aria-pressed={previewSkin === "cream"}
                  onClick={() => setPreviewSkin("cream")}
                >
                  Cream
                </button>
                <button
                  type="button"
                  aria-pressed={previewSkin === "midnight"}
                  onClick={() => setPreviewSkin("midnight")}
                >
                  Navy
                </button>
                <button
                  type="button"
                  aria-pressed={previewSkin === "clone"}
                  onClick={() => {
                    setPreviewSkin("clone");
                    setSnapshot(captureCurrentPage());
                  }}
                >
                  Clone
                </button>
              </div>
            </div>
          </fieldset>

          {/* TEST REAL ROUTE TRANSITION */}
          <fieldset>
            <legend>Test Real Page Slice</legend>
            <div className={s.navTestGrid}>
              {[
                { href: "/", label: "→ Home" },
                { href: "/order", label: "→ Order" },
                { href: "/faq", label: "→ FAQ" },
                { href: "/contact", label: "→ Contact" },
              ].map((r) => (
                <button
                  key={r.href}
                  type="button"
                  className={s.tBtn}
                  onClick={() => sliceNavigate(r.href)}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </fieldset>

          {/* TOGGLES */}
          <fieldset>
            <legend>Options &amp; Debug Guides</legend>
            <label className={s.checkRow}>
              <input
                type="checkbox"
                checked={settings.enabled}
                onChange={(e) => updateSetting("enabled", e.target.checked)}
              />
              <span>Enable cleaver slice on site link clicks</span>
            </label>
            <label className={s.checkRow}>
              <input
                type="checkbox"
                checked={settings.showGuides}
                onChange={(e) => updateSetting("showGuides", e.target.checked)}
              />
              <span>Show Green Mask Edge + Red Motion Arrow</span>
            </label>
          </fieldset>

          {/* ENTRY ANGLE & PATH DIRECTION */}
          <fieldset>
            <legend>Entry Direction &amp; Angle</legend>
            <div className={s.dirPresetRow}>
              {DIRECTION_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className={s.stopBtn}
                  data-active={settings.travelAngle === p.travelAngle || undefined}
                  onClick={() =>
                    setSettings((prev) => ({
                      ...prev,
                      travelAngle: p.travelAngle,
                      knifeRotation: p.knifeRotation,
                    }))
                  }
                >
                  {p.label}
                </button>
              ))}
            </div>

            <label className={s.sliderRow}>
              <span>Travel Angle (Coming From)</span>
              <b>{settings.travelAngle}°</b>
              <input
                type="range"
                min={-180}
                max={180}
                step={1}
                value={settings.travelAngle}
                onChange={(e) => updateSetting("travelAngle", Number(e.target.value))}
              />
            </label>

            <label className={s.sliderRow}>
              <span>Path Center Shift X</span>
              <b>{settings.originOffsetX}%</b>
              <input
                type="range"
                min={-50}
                max={50}
                step={1}
                value={settings.originOffsetX}
                onChange={(e) => updateSetting("originOffsetX", Number(e.target.value))}
              />
            </label>

            <label className={s.sliderRow}>
              <span>Path Center Shift Y</span>
              <b>{settings.originOffsetY}%</b>
              <input
                type="range"
                min={-50}
                max={50}
                step={1}
                value={settings.originOffsetY}
                onChange={(e) => updateSetting("originOffsetY", Number(e.target.value))}
              />
            </label>

            <label className={s.sliderRow}>
              <span>Start Offset</span>
              <b>{settings.startOffset.toFixed(2)}</b>
              <input
                type="range"
                min={-2.0}
                max={-0.3}
                step={0.05}
                value={settings.startOffset}
                onChange={(e) => updateSetting("startOffset", Number(e.target.value))}
              />
            </label>

            <label className={s.sliderRow}>
              <span>End Offset</span>
              <b>+{settings.endOffset.toFixed(2)}</b>
              <input
                type="range"
                min={0.3}
                max={2.0}
                step={0.05}
                value={settings.endOffset}
                onChange={(e) => updateSetting("endOffset", Number(e.target.value))}
              />
            </label>
          </fieldset>

          {/* BLADE SIZE, ROTATION & BLUR */}
          <fieldset>
            <legend>Cleaver Size, Rotation &amp; Blur</legend>
            <label className={s.sliderRow}>
              <span>Duration</span>
              <b>{settings.durationMs}ms</b>
              <input
                type="range"
                min={250}
                max={3000}
                step={50}
                value={settings.durationMs}
                onChange={(e) => updateSetting("durationMs", Number(e.target.value))}
              />
            </label>

            <label className={s.selectRow}>
              <span>Easing</span>
              <select
                value={settings.easing}
                onChange={(e) => updateSetting("easing", e.target.value as TransitionEasing)}
              >
                {EASING_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>{opt.label}</option>
                ))}
              </select>
            </label>

            <label className={s.sliderRow}>
              <span>Knife Size (Scale)</span>
              <b>{settings.knifeScale.toFixed(2)}×</b>
              <input
                type="range"
                min={0.35}
                max={3.2}
                step={0.02}
                value={settings.knifeScale}
                onChange={(e) => updateSetting("knifeScale", Number(e.target.value))}
              />
            </label>

            <label className={s.sliderRow}>
              <span>Knife Rotation</span>
              <b>{settings.knifeRotation}°</b>
              <input
                type="range"
                min={-180}
                max={180}
                step={1}
                value={settings.knifeRotation}
                onChange={(e) => updateSetting("knifeRotation", Number(e.target.value))}
              />
            </label>

            <label className={s.sliderRow}>
              <span>Cleaver Image Blur</span>
              <b>{settings.knifeBlurPx.toFixed(1)}px</b>
              <input
                type="range"
                min={0}
                max={24}
                step={0.5}
                value={settings.knifeBlurPx}
                onChange={(e) => updateSetting("knifeBlurPx", Number(e.target.value))}
              />
            </label>

            <label className={s.sliderRow}>
              <span>Dynamic Motion Blur (Mid-Slice)</span>
              <b>{settings.motionBlurStrength.toFixed(1)}px</b>
              <input
                type="range"
                min={0}
                max={24}
                step={0.5}
                value={settings.motionBlurStrength}
                onChange={(e) => updateSetting("motionBlurStrength", Number(e.target.value))}
              />
            </label>

            <label className={s.sliderRow}>
              <span>Old Page Peak Blur</span>
              <b>{settings.oldPageBlurPx.toFixed(1)}px</b>
              <input
                type="range"
                min={0}
                max={20}
                step={0.5}
                value={settings.oldPageBlurPx}
                onChange={(e) => updateSetting("oldPageBlurPx", Number(e.target.value))}
              />
            </label>

            <label className={s.sliderRow}>
              <span>Old Page Blur Start</span>
              <b>{settings.oldPageBlurStartPct}%</b>
              <input
                type="range"
                min={0}
                max={95}
                step={1}
                value={settings.oldPageBlurStartPct}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setSettings((prev) => ({
                    ...prev,
                    oldPageBlurStartPct: v,
                    oldPageBlurEndPct: Math.max(prev.oldPageBlurEndPct, Math.min(100, v + 5)),
                  }));
                  setSaveMsg("");
                }}
              />
            </label>

            <label className={s.sliderRow}>
              <span>Old Page Blur End ({Math.round(((settings.oldPageBlurEndPct - settings.oldPageBlurStartPct) / 100) * settings.durationMs)}ms)</span>
              <b>{settings.oldPageBlurEndPct}%</b>
              <input
                type="range"
                min={5}
                max={100}
                step={1}
                value={settings.oldPageBlurEndPct}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setSettings((prev) => ({
                    ...prev,
                    oldPageBlurEndPct: v,
                    oldPageBlurStartPct: Math.min(prev.oldPageBlurStartPct, Math.max(0, v - 5)),
                  }));
                  setSaveMsg("");
                }}
              />
            </label>

            <label className={s.sliderRow}>
              <span>Blade Shadow Blur</span>
              <b>{settings.shadowBlur}px</b>
              <input
                type="range"
                min={0}
                max={80}
                step={2}
                value={settings.shadowBlur}
                onChange={(e) => updateSetting("shadowBlur", Number(e.target.value))}
              />
            </label>

            <label className={s.sliderRow}>
              <span>Blade Shadow Opacity</span>
              <b>{Math.round(settings.shadowOpacity * 100)}%</b>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.shadowOpacity}
                onChange={(e) => updateSetting("shadowOpacity", Number(e.target.value))}
              />
            </label>
          </fieldset>

          {/* INDEPENDENT MASK SIZE, ANGLE, OFFSET & FEATHER */}
          <fieldset>
            <legend>Mask Size, Angle &amp; Alignment</legend>
            <label className={s.sliderRow}>
              <span>Mask Size (Scale)</span>
              <b>{settings.maskScale.toFixed(2)}×</b>
              <input
                type="range"
                min={0.4}
                max={2.2}
                step={0.02}
                value={settings.maskScale}
                onChange={(e) => updateSetting("maskScale", Number(e.target.value))}
              />
            </label>

            <label className={s.sliderRow}>
              <span>Mask Angle Offset</span>
              <b>{settings.maskAngleOffset}°</b>
              <input
                type="range"
                min={-45}
                max={45}
                step={1}
                value={settings.maskAngleOffset}
                onChange={(e) => updateSetting("maskAngleOffset", Number(e.target.value))}
              />
            </label>

            <label className={s.sliderRow}>
              <span>Mask Forward / Back Offset</span>
              <b>{settings.maskOffsetPx}px</b>
              <input
                type="range"
                min={-120}
                max={120}
                step={1}
                value={settings.maskOffsetPx}
                onChange={(e) => updateSetting("maskOffsetPx", Number(e.target.value))}
              />
            </label>

            <label className={s.sliderRow}>
              <span>Mask X Offset</span>
              <b>{settings.maskOffsetX}px</b>
              <input
                type="range"
                min={-240}
                max={240}
                step={2}
                value={settings.maskOffsetX}
                onChange={(e) => updateSetting("maskOffsetX", Number(e.target.value))}
              />
            </label>

            <label className={s.sliderRow}>
              <span>Mask Y Offset</span>
              <b>{settings.maskOffsetY}px</b>
              <input
                type="range"
                min={-240}
                max={240}
                step={2}
                value={settings.maskOffsetY}
                onChange={(e) => updateSetting("maskOffsetY", Number(e.target.value))}
              />
            </label>

            <label className={s.sliderRow}>
              <span>Mask Edge Feather (Softness)</span>
              <b>{settings.maskFeatherPx}px</b>
              <input
                type="range"
                min={0}
                max={40}
                step={1}
                value={settings.maskFeatherPx}
                onChange={(e) => updateSetting("maskFeatherPx", Number(e.target.value))}
              />
            </label>
          </fieldset>

          {/* 3D PAGE MOTION: PERSPECTIVE & PRESETS */}
          <fieldset>
            <legend>3D Page Motion Presets &amp; Camera</legend>
            <div className={s.dirPresetRow}>
              {[
                {
                  label: "Flat (0)",
                  vals: {
                    oldPageX: 0, oldPageY: 0, oldPageZ: 0, oldPageRotX: 0, oldPageRotY: 0, oldPageRotZ: 0,
                    newPageX: 0, newPageY: 0, newPageZ: 0, newPageRotX: 0, newPageRotY: 0, newPageRotZ: 0,
                  },
                },
                {
                  label: "Chop & Drop",
                  vals: {
                    oldPageX: 40, oldPageY: 110, oldPageZ: -120, oldPageRotX: 6, oldPageRotY: 0, oldPageRotZ: 4,
                    newPageX: 0, newPageY: 40, newPageZ: -140, newPageRotX: -4, newPageRotY: 0, newPageRotZ: 0,
                  },
                },
                {
                  label: "3D Swing",
                  vals: {
                    oldPageX: 120, oldPageY: 30, oldPageZ: -180, oldPageRotX: 0, oldPageRotY: -14, oldPageRotZ: 3,
                    newPageX: -90, newPageY: 0, newPageZ: -200, newPageRotX: 0, newPageRotY: 12, newPageRotZ: -2,
                  },
                },
                {
                  label: "Zoom Push",
                  vals: {
                    oldPageX: 0, oldPageY: 40, oldPageZ: 140, oldPageRotX: 0, oldPageRotY: 0, oldPageRotZ: 2,
                    newPageX: 0, newPageY: 30, newPageZ: -260, newPageRotX: 5, newPageRotY: 0, newPageRotZ: 0,
                  },
                },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className={s.stopBtn}
                  onClick={() => {
                    setSettings((prev) => ({ ...prev, ...preset.vals }));
                    setSaveMsg("");
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <label className={s.sliderRow}>
              <span>3D Perspective Depth</span>
              <b>{settings.pagePerspectivePx}px</b>
              <input
                type="range"
                min={400}
                max={3000}
                step={50}
                value={settings.pagePerspectivePx}
                onChange={(e) => updateSetting("pagePerspectivePx", Number(e.target.value))}
              />
            </label>
          </fieldset>

          {/* OLD PAGE (OUTGOING) POSITION XYZ & ROTATION XYZ */}
          <fieldset>
            <legend>Old Page Timing, Position (XYZ) &amp; Rotation</legend>
            <label className={s.sliderRow}>
              <span>Old Page Start Time</span>
              <b>{settings.oldPageStartPct}%</b>
              <input
                type="range"
                min={0}
                max={95}
                step={1}
                value={settings.oldPageStartPct}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setSettings((prev) => ({
                    ...prev,
                    oldPageStartPct: v,
                    oldPageEndPct: Math.max(prev.oldPageEndPct, Math.min(100, v + 5)),
                  }));
                  setSaveMsg("");
                }}
              />
            </label>
            <label className={s.sliderRow}>
              <span>Old Page End Time</span>
              <b>{settings.oldPageEndPct}%</b>
              <input
                type="range"
                min={5}
                max={100}
                step={1}
                value={settings.oldPageEndPct}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setSettings((prev) => ({
                    ...prev,
                    oldPageEndPct: v,
                    oldPageStartPct: Math.min(prev.oldPageStartPct, Math.max(0, v - 5)),
                  }));
                  setSaveMsg("");
                }}
              />
            </label>
            <label className={s.sliderRow}>
              <span>Old Page X</span>
              <b>{settings.oldPageX}px</b>
              <input
                type="range"
                min={-600}
                max={600}
                step={5}
                value={settings.oldPageX}
                onChange={(e) => updateSetting("oldPageX", Number(e.target.value))}
              />
            </label>
            <label className={s.sliderRow}>
              <span>Old Page Y</span>
              <b>{settings.oldPageY}px</b>
              <input
                type="range"
                min={-600}
                max={600}
                step={5}
                value={settings.oldPageY}
                onChange={(e) => updateSetting("oldPageY", Number(e.target.value))}
              />
            </label>
            <label className={s.sliderRow}>
              <span>Old Page Z (Depth)</span>
              <b>{settings.oldPageZ}px</b>
              <input
                type="range"
                min={-900}
                max={500}
                step={10}
                value={settings.oldPageZ}
                onChange={(e) => updateSetting("oldPageZ", Number(e.target.value))}
              />
            </label>
            <label className={s.sliderRow}>
              <span>Old Page Rotate X</span>
              <b>{settings.oldPageRotX}°</b>
              <input
                type="range"
                min={-45}
                max={45}
                step={1}
                value={settings.oldPageRotX}
                onChange={(e) => updateSetting("oldPageRotX", Number(e.target.value))}
              />
            </label>
            <label className={s.sliderRow}>
              <span>Old Page Rotate Y</span>
              <b>{settings.oldPageRotY}°</b>
              <input
                type="range"
                min={-45}
                max={45}
                step={1}
                value={settings.oldPageRotY}
                onChange={(e) => updateSetting("oldPageRotY", Number(e.target.value))}
              />
            </label>
            <label className={s.sliderRow}>
              <span>Old Page Rotate Z</span>
              <b>{settings.oldPageRotZ}°</b>
              <input
                type="range"
                min={-45}
                max={45}
                step={1}
                value={settings.oldPageRotZ}
                onChange={(e) => updateSetting("oldPageRotZ", Number(e.target.value))}
              />
            </label>
          </fieldset>

          {/* NEW PAGE (INCOMING) POSITION XYZ & ROTATION XYZ */}
          <fieldset>
            <legend>New Page Timing, Position (XYZ) &amp; Rotation</legend>
            <label className={s.sliderRow}>
              <span>New Page Start Time</span>
              <b>{settings.newPageStartPct}%</b>
              <input
                type="range"
                min={0}
                max={95}
                step={1}
                value={settings.newPageStartPct}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setSettings((prev) => ({
                    ...prev,
                    newPageStartPct: v,
                    newPageEndPct: Math.max(prev.newPageEndPct, Math.min(100, v + 5)),
                  }));
                  setSaveMsg("");
                }}
              />
            </label>
            <label className={s.sliderRow}>
              <span>New Page End Time</span>
              <b>{settings.newPageEndPct}%</b>
              <input
                type="range"
                min={5}
                max={100}
                step={1}
                value={settings.newPageEndPct}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setSettings((prev) => ({
                    ...prev,
                    newPageEndPct: v,
                    newPageStartPct: Math.min(prev.newPageStartPct, Math.max(0, v - 5)),
                  }));
                  setSaveMsg("");
                }}
              />
            </label>
            <label className={s.sliderRow}>
              <span>New Page Start X</span>
              <b>{settings.newPageX}px</b>
              <input
                type="range"
                min={-600}
                max={600}
                step={5}
                value={settings.newPageX}
                onChange={(e) => updateSetting("newPageX", Number(e.target.value))}
              />
            </label>
            <label className={s.sliderRow}>
              <span>New Page Start Y</span>
              <b>{settings.newPageY}px</b>
              <input
                type="range"
                min={-600}
                max={600}
                step={5}
                value={settings.newPageY}
                onChange={(e) => updateSetting("newPageY", Number(e.target.value))}
              />
            </label>
            <label className={s.sliderRow}>
              <span>New Page Start Z (Depth)</span>
              <b>{settings.newPageZ}px</b>
              <input
                type="range"
                min={-900}
                max={500}
                step={10}
                value={settings.newPageZ}
                onChange={(e) => updateSetting("newPageZ", Number(e.target.value))}
              />
            </label>
            <label className={s.sliderRow}>
              <span>New Page Start Rotate X</span>
              <b>{settings.newPageRotX}°</b>
              <input
                type="range"
                min={-45}
                max={45}
                step={1}
                value={settings.newPageRotX}
                onChange={(e) => updateSetting("newPageRotX", Number(e.target.value))}
              />
            </label>
            <label className={s.sliderRow}>
              <span>New Page Start Rotate Y</span>
              <b>{settings.newPageRotY}°</b>
              <input
                type="range"
                min={-45}
                max={45}
                step={1}
                value={settings.newPageRotY}
                onChange={(e) => updateSetting("newPageRotY", Number(e.target.value))}
              />
            </label>
            <label className={s.sliderRow}>
              <span>New Page Start Rotate Z</span>
              <b>{settings.newPageRotZ}°</b>
              <input
                type="range"
                min={-45}
                max={45}
                step={1}
                value={settings.newPageRotZ}
                onChange={(e) => updateSetting("newPageRotZ", Number(e.target.value))}
              />
            </label>
          </fieldset>

          <div className={s.footBtns}>
            <button type="button" className={s.tBtnPrimary} onClick={() => void saveSettings()}>
              Save to Site
            </button>
            <button
              type="button"
              className={s.tBtn}
              onClick={() => {
                setSettings(DEFAULT_TRANSITION_SETTINGS);
                setSaveMsg("Reset to defaults.");
              }}
            >
              Reset
            </button>
          </div>
          {saveMsg && <p className="tm-tune-status" role="status">{saveMsg}</p>}
        </aside>
      )}
    </>
  );
}

