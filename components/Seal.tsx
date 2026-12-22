import { useId } from "react";

const rays = Array.from({ length: 48 }, (_, i) => {
  const a = (i * Math.PI) / 24;
  const at = (r: number) => [(150 + r * Math.cos(a)).toFixed(1), (150 + r * Math.sin(a)).toFixed(1)];
  const [x1, y1] = at(110);
  const [x2, y2] = at(i % 2 ? 122 : 127);
  return { x1, y1, x2, y2, strokeWidth: i % 2 ? 3 : 5 };
});

/** The shop's badge. Uses the brand constants, so it looks the same in both themes. */
export function Seal({ size, decorative = false }: { size?: number; decorative?: boolean }) {
  const id = useId();
  const top = `${id}-top`;
  const bottom = `${id}-bottom`;
  return (
    <svg
      viewBox="0 0 300 300"
      className="tm-seal"
      width={size}
      height={size}
      {...(decorative
        ? { "aria-hidden": true }
        : { role: "img", "aria-label": "Thuringer Meats badge: butcher, established 1973" })}
    >
      <defs>
        <path id={top} d="M72 150 A78 78 0 0 1 228 150" />
        <path id={bottom} d="M60 150 A90 90 0 0 0 240 150" />
      </defs>
      <rect x="8" y="8" width="284" height="284" className="bg" strokeWidth="3" />
      <rect x="16" y="16" width="268" height="268" className="ln" strokeWidth="1.2" />
      <g className="ln" strokeWidth="2">
        <rect x="10" y="10" width="16" height="16" />
        <rect x="274" y="10" width="16" height="16" />
        <rect x="10" y="274" width="16" height="16" />
        <rect x="274" y="274" width="16" height="16" />
      </g>
      <circle cx="150" cy="150" r="132" className="ln" strokeWidth="3" />
      <g className="rays">
        {rays.map((r, i) => (
          <line key={i} {...r} />
        ))}
      </g>
      <circle cx="150" cy="150" r="104" className="bg" strokeWidth="3" />
      <circle cx="150" cy="150" r="97" className="ln" strokeWidth="1" strokeDasharray="4 4" />
      <text className="t1">
        <textPath href={`#${top}`} startOffset="50%" textAnchor="middle">THURINGER MEATS</textPath>
      </text>
      <text className="t2">
        <textPath href={`#${bottom}`} startOffset="50%" textAnchor="middle">ARLINGTON HEIGHTS · IL</textPath>
      </text>
      <path d="M70 132 L230 132 L222 150 L230 168 L70 168 L78 150 Z" className="rib" />
      <path d="M70 132 L58 124 L64 150 L58 176 L70 168Z M230 132 L242 124 L236 150 L242 176 L230 168Z" className="g" />
      <text x="150" y="158.5" textAnchor="middle" className="t3">BUTCHER</text>
      <text x="150" y="196" textAnchor="middle" className="t4">EST. 1973</text>
      <g className="g">
        <circle cx="150" cy="108" r="4" />
        <circle cx="132" cy="112" r="2.5" />
        <circle cx="168" cy="112" r="2.5" />
      </g>
    </svg>
  );
}
