"use client";

import Link from "next/link";
import { useState } from "react";
import s from "./page.module.css";

const DEVICES = [
  { label: "iPhone SE", width: 375, height: 667, icon: "📱", category: "Mobile" },
  { label: "iPhone 14", width: 390, height: 844, icon: "📱", category: "Mobile" },
  { label: "iPhone Pro Max", width: 430, height: 932, icon: "📱", category: "Mobile" },
  { label: "iPad Mini", width: 768, height: 900, icon: "📋", category: "Tablet" },
  { label: "iPad Pro", width: 1024, height: 900, icon: "📋", category: "Tablet" },
  { label: "Desktop", width: 1500, height: 900, icon: "🖥️", category: "Desktop" },
];

const ROUTES = [
  { label: "Home", path: "/" },
  { label: "Order Counter", path: "/order" },
  { label: "Complete Order", path: "/order/complete" },
  { label: "Big Order", path: "/order/complete?big=1" },
  { label: "Delivery", path: "/delivery" },
  { label: "Recipes", path: "/recipes" },
  { label: "FAQ", path: "/faq" },
  { label: "Contact", path: "/contact" },
  { label: "Customer Account", path: "/account" },
  { label: "Shop Admin", path: "/admin" },
  { label: "Engravings", path: "/engravings" },
];

export function ResponsivePreview() {
  const [deviceIdx, setDeviceIdx] = useState(1);
  const [routeIdx, setRouteIdx] = useState(0);
  const device = DEVICES[deviceIdx];
  const route = ROUTES[routeIdx];

  const openPopup = () => {
    window.open(
      route.path,
      "_blank",
      `noopener,noreferrer,width=${device.width},height=${Math.min(device.height, 860)},menubar=no,toolbar=no`,
    );
  };

  // Scale wide desktop/tablet viewports cleanly inside the preview card
  const stageMaxW = 920;
  const scale = device.width > stageMaxW ? stageMaxW / device.width : 1;
  const visibleHeight = Math.round(Math.min(device.height, 740) * scale);

  return (
    <div className={s.respWrap}>
      <div className={s.respControls}>
        <div className={s.respGroup}>
          <span className={s.respLabel}>Device Viewport</span>
          <div className={s.respTabs}>
            {DEVICES.map((d, i) => (
              <button
                key={d.label}
                type="button"
                className={s.respTab}
                data-active={i === deviceIdx || undefined}
                onClick={() => setDeviceIdx(i)}
              >
                <span>{d.icon} {d.label}</span>
                <small>{d.width}px</small>
              </button>
            ))}
          </div>
        </div>

        <div className={s.respGroup}>
          <span className={s.respLabel}>Target Route</span>
          <div className={s.respPills}>
            {ROUTES.map((r, i) => (
              <button
                key={r.path}
                type="button"
                className={s.respPill}
                data-active={i === routeIdx || undefined}
                onClick={() => setRouteIdx(i)}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={s.respBar}>
        <div className={s.respMeta}>
          <strong>{device.icon} {device.label}</strong>
          <code>{device.width}px × {device.height}px</code>
          <span className={s.respTag}>{device.category}</span>
          {scale < 1 && <span className={s.respScale}>{Math.round(scale * 100)}% zoom</span>}
        </div>
        <div className={s.respActions}>
          <button type="button" className={s.respLaunch} onClick={openPopup}>
            Open {device.width}px window ↗
          </button>
          <Link href={route.path} className={s.respDirect}>
            Visit {route.path}
          </Link>
        </div>
      </div>

      <div className={s.respStage}>
        <div
          className={s.respDevice}
          style={{
            width: Math.round(device.width * scale),
          }}
        >
          <div className={s.respChrome}>
            <span className={s.respDots} aria-hidden="true"><i /><i /><i /></span>
            <span className={s.respUrl}>thuringermeats.com{route.path === "/" ? "" : route.path}</span>
          </div>
          <div className={s.respViewport} style={{ height: visibleHeight }}>
            <iframe
              key={`${route.path}-${device.width}`}
              title={`${route.label} at ${device.width}px`}
              src={route.path}
              style={{
                width: device.width,
                height: Math.round(visibleHeight / scale),
                transform: scale < 1 ? `scale(${scale})` : undefined,
                transformOrigin: "top left",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
