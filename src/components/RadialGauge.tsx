"use client";
import { useEffect, useState } from "react";

/** Precision radial score gauge — glowing SVG arc, graduation ticks, score status badge */
export default function RadialGauge({ value, size = 220 }: { value: number | null; size?: number }) {
  const display = value ?? 0;
  const animated = useAnimatedValue(display);
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.38;
  const circumference = 2 * Math.PI * r;
  const arcLength = circumference * 0.75; // 270 degrees
  const offset = arcLength * (1 - animated / 100);
  const rotation = 135; // Start bottom-left

  const color =
    display >= 80 ? "var(--good)" : display >= 50 ? "var(--warn)" : "var(--bad)";
  const glow =
    display >= 80
      ? "rgba(16,185,129,0.35)"
      : display >= 50
      ? "rgba(245,158,11,0.35)"
      : "rgba(244,63,94,0.35)";

  const statusLabel =
    display >= 80
      ? "AGENT-READY"
      : display >= 50
      ? "MODERATE READINESS"
      : display > 0
      ? "CRITICAL DEFICIT"
      : "PENDING EVALUATION";

  // Graduation ticks (every 10% across 270 deg)
  const ticks = Array.from({ length: 21 }, (_, i) => {
    const angle = rotation + (i / 20) * 270;
    const rad = (angle * Math.PI) / 180;
    const innerR = r - 12;
    const outerR = r - 6;
    const isMajor = i % 5 === 0;
    return {
      x1: cx + innerR * Math.cos(rad),
      y1: cy + innerR * Math.sin(rad),
      x2: cx + (isMajor ? outerR + 2 : outerR) * Math.cos(rad),
      y2: cy + (isMajor ? outerR + 2 : outerR) * Math.sin(rad),
      isMajor,
    };
  });

  return (
    <div className="radial-gauge-wrap" role="img" aria-label={`Readiness score: ${value ?? "N/A"} out of 100`}>
      <div className="gauge-dial-container" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <defs>
            <filter id="gauge-neon-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient id="gauge-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--accent)" />
              <stop offset="100%" stopColor={color} />
            </linearGradient>
          </defs>

          {/* Dial Background Disc */}
          <circle cx={cx} cy={cy} r={r + 14} fill="var(--panel)" opacity={0.6} />

          {/* Background Graduation Ticks */}
          {ticks.map((t, idx) => (
            <line
              key={idx}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke="var(--line)"
              strokeWidth={t.isMajor ? 2 : 1}
              opacity={t.isMajor ? 0.8 : 0.4}
            />
          ))}

          {/* Background Track Arc */}
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="var(--line)"
            strokeWidth={size * 0.055}
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
            transform={`rotate(${rotation} ${cx} ${cy})`}
            opacity={0.35}
          />

          {/* Active Gradient Arc with Glow */}
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="url(#gauge-gradient)"
            strokeWidth={size * 0.055}
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeDashoffset={offset}
            transform={`rotate(${rotation} ${cx} ${cy})`}
            filter="url(#gauge-neon-glow)"
            style={{
              transition: "stroke-dashoffset 1.3s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          />

          {/* Center Metric */}
          <text
            x={cx}
            y={cy - 6}
            textAnchor="middle"
            dominantBaseline="central"
            fill="var(--text)"
            fontSize={size * 0.28}
            fontWeight={800}
            fontFamily="var(--font-mono, monospace)"
            style={{ letterSpacing: "-0.04em" }}
          >
            {value == null ? "—" : animated}
          </text>
          <text
            x={cx}
            y={cy + size * 0.14}
            textAnchor="middle"
            dominantBaseline="central"
            fill="var(--mute)"
            fontSize={size * 0.075}
            fontWeight={600}
            style={{ letterSpacing: "0.08em" }}
          >
            INDEX / 100
          </text>
        </svg>

        {/* Dynamic Glow Halo */}
        {value != null && animated > 0 && (
          <div
            className="gauge-ambient-glow"
            style={{
              boxShadow: `0 0 ${size * 0.35}px ${glow}`,
            }}
          />
        )}
      </div>

      <div className="gauge-status-chip" style={{ borderColor: color, color }}>
        <span className="gauge-pulse-dot" style={{ background: color }} />
        <span>{statusLabel}</span>
      </div>
    </div>
  );
}

function useAnimatedValue(to: number) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return setV(to);
    }
    let raf = 0;
    const t0 = performance.now();
    const duration = 1200;
    const run = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      // Ease out expo
      const ease = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      setV(Math.round(to * ease));
      if (p < 1) raf = requestAnimationFrame(run);
    };
    setV(0);
    raf = requestAnimationFrame(run);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return v;
}
