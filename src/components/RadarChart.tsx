"use client";
import { useEffect, useState } from "react";
import { CategoryIcon } from "./Icons";

const LABELS: Record<string, string> = {
  DISCOVERABILITY: "Discoverability",
  STRUCTURE: "Structure",
  "SEMANTIC CLARITY": "Semantics",
  ACTIONS: "Actions",
  FORMS: "Forms",
  "MACHINE DATA": "Machine Data",
  ACCESSIBILITY: "Accessibility",
  "AGENT PROTOCOLS": "Agent Protocols",
};

/** Interactive radar/spider chart for category scores with modern SVG graphics & tooltips */
export default function RadarChart({
  categories,
  size = 360,
}: {
  categories: { category: string; score: number | null }[];
  size?: number;
}) {
  const cats = categories.filter((c) => c.score != null) as { category: string; score: number }[];
  const n = cats.length;
  const cx = size / 2;
  const cy = size / 2;
  const R = size * 0.35; // max radius
  const [hovered, setHovered] = useState<number | null>(null);
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 80);
    return () => clearTimeout(t);
  }, []);

  if (n < 3) return null;

  const angleStep = (2 * Math.PI) / n;
  const startAngle = -Math.PI / 2; // top

  const point = (i: number, r: number): [number, number] => {
    const a = startAngle + i * angleStep;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };

  const polygon = (radius: number) =>
    Array.from({ length: n }, (_, i) => point(i, radius).join(",")).join(" ");

  const dataPolygon = cats
    .map((c, i) => point(i, animated ? ((c.score || 0) / 100) * R : 0).join(","))
    .join(" ");

  const col = (v: number) => (v >= 80 ? "var(--good)" : v >= 50 ? "var(--warn)" : "var(--bad)");

  const activeCat = hovered != null ? cats[hovered] : null;

  return (
    <div className="radar-chart-container" role="img" aria-label="Agent readiness category radar chart">
      <div className="radar-svg-box" style={{ width: size, height: size, margin: "0 auto" }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <defs>
            <radialGradient id="radar-glow-grad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.3" />
              <stop offset="80%" stopColor="var(--accent)" stopOpacity="0.08" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="radar-poly-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.45" />
              <stop offset="100%" stopColor="var(--accent2, #38bdf8)" stopOpacity="0.15" />
            </linearGradient>
            <filter id="radar-edge-glow">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Background Ambient Glow */}
          <circle cx={cx} cy={cy} r={R} fill="url(#radar-glow-grad)" />

          {/* Grid concentric rings */}
          {[0.25, 0.5, 0.75, 1].map((f) => (
            <polygon
              key={f}
              points={polygon(R * f)}
              fill="none"
              stroke="var(--line)"
              strokeWidth={1}
              strokeDasharray={f === 1 ? undefined : "3 3"}
              opacity={f === 1 ? 0.7 : 0.4}
            />
          ))}

          {/* Ring percentage markers */}
          {[25, 50, 75, 100].map((val) => (
            <text
              key={val}
              x={cx + 4}
              y={cy - (R * (val / 100)) + 3}
              fill="var(--mute)"
              fontSize={8}
              fontFamily="var(--font-mono, monospace)"
              opacity={0.6}
            >
              {val}%
            </text>
          ))}

          {/* Axis spoke lines */}
          {cats.map((_, i) => {
            const [x, y] = point(i, R);
            return (
              <line
                key={i}
                x1={cx}
                y1={cy}
                x2={x}
                y2={y}
                stroke="var(--line)"
                strokeWidth={1}
                opacity={0.5}
              />
            );
          })}

          {/* Data Polygon Fill & Stroke */}
          <polygon
            points={dataPolygon}
            fill="url(#radar-poly-grad)"
            stroke="var(--accent)"
            strokeWidth={2.5}
            filter="url(#radar-edge-glow)"
            style={{
              transition: "all 1s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          />

          {/* Data Vertex Nodes */}
          {cats.map((c, i) => {
            const [x, y] = point(i, animated ? (c.score / 100) * R : 0);
            const isHovered = hovered === i;
            const nodeColor = col(c.score);

            return (
              <g
                key={i}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                style={{ cursor: "pointer" }}
              >
                {/* Outer halo on hover */}
                {isHovered && (
                  <circle
                    cx={x}
                    cy={y}
                    r={14}
                    fill={nodeColor}
                    opacity={0.25}
                    className="radar-pulse-ring"
                  />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={isHovered ? 7 : 5}
                  fill={nodeColor}
                  stroke="var(--panel)"
                  strokeWidth={2}
                  style={{
                    transition: "all 0.25s ease, cx 1s cubic-bezier(0.16,1,0.3,1), cy 1s cubic-bezier(0.16,1,0.3,1)",
                  }}
                />
              </g>
            );
          })}

          {/* Category Axis Labels with interactive hover */}
          {cats.map((c, i) => {
            const [x, y] = point(i, R + 26);
            const isHovered = hovered === i;
            const labelText = LABELS[c.category] ?? c.category;

            return (
              <g
                key={`lbl-${i}`}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                style={{ cursor: "pointer" }}
              >
                <text
                  x={x}
                  y={y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={isHovered ? "var(--text)" : "var(--mute)"}
                  fontSize={11}
                  fontWeight={isHovered ? 700 : 500}
                  style={{
                    transition: "all 0.2s ease",
                    letterSpacing: "-0.01em",
                  }}
                >
                  {labelText}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Floating Insight Card under chart */}
      <div className="radar-detail-bar">
        {activeCat ? (
          <div className="radar-detail-active">
            <div className="detail-cat-name">
              <CategoryIcon category={activeCat.category} size={15} />
              <span>{LABELS[activeCat.category] ?? activeCat.category}</span>
            </div>
            <div className="detail-cat-score">
              <span className="detail-score-val" style={{ color: col(activeCat.score) }}>
                {activeCat.score}%
              </span>
              <span className="detail-score-badge" style={{ borderColor: col(activeCat.score), color: col(activeCat.score) }}>
                {activeCat.score >= 80 ? "STRONG" : activeCat.score >= 50 ? "MODERATE" : "CRITICAL"}
              </span>
            </div>
          </div>
        ) : (
          <div className="radar-detail-hint">
            <span>Hover any axis or point to inspect category readiness</span>
          </div>
        )}
      </div>
    </div>
  );
}
