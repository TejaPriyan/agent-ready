"use client";
import { useState } from "react";
import RadialGauge from "./RadialGauge";
import {
  CategoryIcon,
  SwordsIcon,
  TrophyIcon,
  LinkIcon,
  LayersIcon,
  CheckIcon,
  XIcon,
} from "./Icons";

const BENCHMARKS: Record<string, any> = {
  modern: {
    site: "https://agentic-store.example",
    name: "Modern Agent-Ready Site",
    overall: 89,
    categories: [
      { category: "DISCOVERABILITY", score: 92 },
      { category: "STRUCTURE", score: 95 },
      { category: "SEMANTIC CLARITY", score: 98 },
      { category: "ACTIONS", score: 90 },
      { category: "FORMS", score: 85 },
      { category: "MACHINE DATA", score: 88 },
      { category: "ACCESSIBILITY", score: 94 },
      { category: "AGENT PROTOCOLS", score: 90 },
    ],
    protocols: { robots: true, sitemap: true, llmsTxt: true, agentsTxt: true, mcpJson: true },
    pages: 18,
    actions: 42,
    forms: 4,
    highlights: [
      "Exposes Model Context Protocol (MCP) server manifest",
      "Publishes structured /llms.txt for autonomous agent indexes",
      "100% native <button> and <a href> interactive controls",
      "Comprehensive Schema.org (Product, Organization, Breadcrumb) JSON-LD",
    ],
  },
  legacy: {
    site: "https://legacy-shop.example",
    name: "Legacy Web Store",
    overall: 48,
    categories: [
      { category: "DISCOVERABILITY", score: 45 },
      { category: "STRUCTURE", score: 55 },
      { category: "SEMANTIC CLARITY", score: 50 },
      { category: "ACTIONS", score: 42 },
      { category: "FORMS", score: 35 },
      { category: "MACHINE DATA", score: 20 },
      { category: "ACCESSIBILITY", score: 48 },
      { category: "AGENT PROTOCOLS", score: 10 },
    ],
    protocols: { robots: true, sitemap: false, llmsTxt: false, agentsTxt: false, mcpJson: false },
    pages: 6,
    actions: 19,
    forms: 2,
    highlights: [
      "No /llms.txt or /agents.txt published",
      "Interactive actions rely on non-native <div onclick>",
      "Ambiguous button labels like 'Learn More' pointing to different targets",
      "No structured data (JSON-LD) or canonical declarations",
    ],
  },
};

interface CompareViewProps {
  currentReport?: any;
}

export default function CompareView({ currentReport }: CompareViewProps) {
  const [siteBKey, setSiteBKey] = useState<"modern" | "legacy">("legacy");

  const siteA = currentReport
    ? {
        site: currentReport.site,
        name: (() => {
          try {
            return new URL(currentReport.site).hostname;
          } catch {
            return currentReport.site;
          }
        })(),
        overall: currentReport.overall ?? 0,
        categories: currentReport.categories || [],
        protocols: {
          robots: !!currentReport.crawl?.robots,
          sitemap: !!currentReport.crawl?.sitemap,
          llmsTxt: !!currentReport.crawl?.llmsTxt,
          agentsTxt: !!currentReport.crawl?.agentsTxt,
          mcpJson: !!currentReport.crawl?.mcpJson,
        },
        pages: currentReport.crawl?.pagesAnalyzed || 1,
        actions: currentReport.crawl?.actions || 0,
        forms: currentReport.crawl?.forms || 0,
        highlights: [
          currentReport.crawl?.llmsTxt ? "Publishes /llms.txt" : "Missing /llms.txt",
          currentReport.crawl?.mcpJson ? "Exposes MCP manifest" : "No MCP manifest detected",
          `${currentReport.categories?.find((c: any) => c.category === "ACTIONS")?.score ?? 0}% Actions readiness`,
        ],
      }
    : BENCHMARKS.modern;

  const siteB = currentReport ? BENCHMARKS[siteBKey] : BENCHMARKS.legacy;

  const delta = siteA.overall - siteB.overall;
  const isAWinner = siteA.overall >= siteB.overall;

  const PROTOCOL_NAMES: Array<[keyof typeof siteA.protocols, string]> = [
    ["robots", "robots.txt"],
    ["sitemap", "sitemap.xml"],
    ["llmsTxt", "llms.txt"],
    ["agentsTxt", "agents.txt"],
    ["mcpJson", ".well-known/mcp.json"],
  ];

  return (
    <div className="compare-view">
      <div className="compare-header">
        <div className="compare-title">
          <SwordsIcon size={24} className="accent-icon" />
          <div>
            <h2>Head-to-Head Agent Readiness Benchmark</h2>
            <p className="sub">
              Compare your website against modern agentic web standards and legacy web patterns.
            </p>
          </div>
        </div>
        {currentReport && (
          <div className="compare-switch-group">
            <label>Compare against: </label>
            <select
              value={siteBKey}
              onChange={(e) => setSiteBKey(e.target.value as "modern" | "legacy")}
              className="compare-select"
            >
              <option value="legacy">Legacy Web Pattern (Score 48)</option>
              <option value="modern">Modern Agentic Architecture (Score 89)</option>
            </select>
          </div>
        )}
      </div>

      {/* Delta Banner */}
      <div className={`compare-delta-banner ${delta >= 0 ? "positive" : "negative"}`}>
        <div className="delta-lead">
          <span className="compare-trophy">
            <TrophyIcon size={28} />
          </span>
          <div>
            <div className="delta-title">
              <strong>{isAWinner ? siteA.name : siteB.name}</strong> leads by{" "}
              <strong>{Math.abs(delta)} points</strong>
            </div>
            <p className="delta-desc">
              {isAWinner
                ? `${siteA.name} provides superior machine structure, accessible actions, and standard protocols.`
                : `${siteB.name} implements stronger machine protocols and semantic navigation.`}
            </p>
          </div>
        </div>
      </div>

      {/* Side by Side Cards */}
      <div className="compare-cards-grid">
        {/* Site A Card */}
        <div className={`compare-card ${isAWinner ? "leader" : ""}`}>
          <div className="compare-card-head">
            <div>
              <span className="compare-tag">TARGET SITE</span>
              <h3>{siteA.name}</h3>
            </div>
            {isAWinner && (
              <span className="winner-badge">
                <TrophyIcon size={13} /> LEADER
              </span>
            )}
          </div>
          <div className="compare-gauge-box">
            <RadialGauge value={siteA.overall} size={150} />
          </div>
          <div className="compare-metrics-row">
            <div>
              <strong>{siteA.pages}</strong>
              <span>Pages</span>
            </div>
            <div>
              <strong>{siteA.actions}</strong>
              <span>Actions</span>
            </div>
            <div>
              <strong>{siteA.forms}</strong>
              <span>Forms</span>
            </div>
          </div>
          <ul className="compare-highlights">
            {siteA.highlights.map((h: string, i: number) => (
              <li key={i}>
                <CheckIcon size={14} className="hi-icon-ok" /> {h}
              </li>
            ))}
          </ul>
        </div>

        {/* Site B Card */}
        <div className={`compare-card ${!isAWinner ? "leader" : ""}`}>
          <div className="compare-card-head">
            <div>
              <span className="compare-tag">BENCHMARK COMPARISON</span>
              <h3>{siteB.name}</h3>
            </div>
            {!isAWinner && (
              <span className="winner-badge">
                <TrophyIcon size={13} /> LEADER
              </span>
            )}
          </div>
          <div className="compare-gauge-box">
            <RadialGauge value={siteB.overall} size={150} />
          </div>
          <div className="compare-metrics-row">
            <div>
              <strong>{siteB.pages}</strong>
              <span>Pages</span>
            </div>
            <div>
              <strong>{siteB.actions}</strong>
              <span>Actions</span>
            </div>
            <div>
              <strong>{siteB.forms}</strong>
              <span>Forms</span>
            </div>
          </div>
          <ul className="compare-highlights">
            {siteB.highlights.map((h: string, i: number) => (
              <li key={i}>
                <CheckIcon size={14} className="hi-icon-ok" /> {h}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Protocols Comparison */}
      <div className="compare-section">
        <div className="section-title-wrap">
          <LinkIcon size={18} />
          <h3>Agent Protocols Comparison</h3>
        </div>
        <table className="compare-table">
          <thead>
            <tr>
              <th>Protocol Standard</th>
              <th>{siteA.name}</th>
              <th>{siteB.name}</th>
            </tr>
          </thead>
          <tbody>
            {PROTOCOL_NAMES.map(([key, label]) => {
              const aVal = siteA.protocols[key];
              const bVal = siteB.protocols[key];
              return (
                <tr key={String(key)}>
                  <td>
                    <strong>{label}</strong>
                  </td>
                  <td>
                    <span className={aVal ? "av-found" : "av-missing"}>
                      {aVal ? <CheckIcon size={13} /> : <XIcon size={13} />}
                      {aVal ? " Supported" : " Missing"}
                    </span>
                  </td>
                  <td>
                    <span className={bVal ? "av-found" : "av-missing"}>
                      {bVal ? <CheckIcon size={13} /> : <XIcon size={13} />}
                      {bVal ? " Supported" : " Missing"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Category Breakdown Comparison */}
      <div className="compare-section">
        <div className="section-title-wrap">
          <LayersIcon size={18} />
          <h3>Category-by-Category Delta</h3>
        </div>
        <div className="compare-cats">
          {siteA.categories.map((catA: any) => {
            const catB = siteB.categories.find((c: any) => c.category === catA.category);
            const scoreA = catA.score ?? 0;
            const scoreB = catB?.score ?? 0;
            const catDelta = scoreA - scoreB;

            return (
              <div key={catA.category} className="compare-cat-row">
                <div className="compare-cat-title">
                  <span className="cat-title-label">
                    <CategoryIcon category={catA.category} size={15} /> {catA.category}
                  </span>
                  <span
                    className={`cat-delta-pill ${
                      catDelta > 0 ? "positive" : catDelta < 0 ? "negative" : "neutral"
                    }`}
                  >
                    {catDelta > 0 ? `+${catDelta}` : catDelta === 0 ? "Tie" : `${catDelta}`}
                  </span>
                </div>
                <div className="compare-bars">
                  <div className="compare-bar-track">
                    <span className="compare-bar-label">
                      {siteA.name} ({scoreA}%)
                    </span>
                    <div className="track">
                      <i style={{ width: `${scoreA}%`, background: "var(--accent)" }} />
                    </div>
                  </div>
                  <div className="compare-bar-track">
                    <span className="compare-bar-label">
                      {siteB.name} ({scoreB}%)
                    </span>
                    <div className="track">
                      <i style={{ width: `${scoreB}%`, background: "var(--accent2)" }} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
