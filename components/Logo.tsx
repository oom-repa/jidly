import { useId } from "react";

/** Znak Nutrimation: dvě šipky v kruhu (broskvová → zelená), uprostřed volitelně název. */
export function LogoMark({ size = 48, className = "" }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f2a35e" />
          <stop offset="0.55" stopColor="#2e8b57" />
          <stop offset="1" stopColor="#145c43" />
        </linearGradient>
      </defs>
      <g fill="none" stroke={`url(#g${id})`} strokeWidth="5" strokeLinecap="round">
        <path d="M12 26 A21 21 0 0 1 46 12" />
        <path d="M52 38 A21 21 0 0 1 18 52" />
      </g>
      <g fill={`url(#g${id})`}>
        <path d="M44 5 L54 14 L41 18 Z" />
        <path d="M20 59 L10 50 L23 46 Z" />
      </g>
      <text x="32" y="39" textAnchor="middle" fontSize="20" fontWeight="900" fill="#1d3557" fontFamily="Nunito, system-ui, sans-serif">
        N
      </text>
    </svg>
  );
}

export function Logo({ size = 40 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={size} />
      <span className="text-ink font-black tracking-tight" style={{ fontSize: size * 0.55 }}>
        Nutrimation
      </span>
    </span>
  );
}
