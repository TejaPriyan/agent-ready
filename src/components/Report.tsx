"use client";
import { useEffect, useState } from "react";
import RadialGauge from "./RadialGauge";
import RadarChart from "./RadarChart";
import CrawlTree from "./CrawlTree";
import AgentView from "./AgentView";
import FixSnippets from "./FixSnippets";
import ProtocolGenerator from "./ProtocolGenerator";
import CompareView from "./CompareView";
import ShareModal from "./ShareModal";
import {
  CategoryIcon,
  FileTextIcon,
  TableIcon,
  ShareIcon,
  PrinterIcon,
  AlertTriangleIcon,
  CheckIcon,
  NetworkIcon,
  SearchIcon,
  ShieldCheckIcon,
  LayersIcon,
} from "./Icons";

const ST: Record<string, [string, string]> = {
  pass: ["Pass", "var(--good)"],
  warn: ["Warning", "var(--warn)"],
  fail: ["Fail", "var(--bad)"],
  "n/a": ["Not applicable", "var(--mute)"],
};
const col = (v: number | null) =>
  v == null ? "var(--mute)" : v >= 80 ? "var(--good)" : v >= 50 ? "var(--warn)" : "var(--bad)";
const pct = (r: number | null) => (r == null ? "" : Math.round(r * 100) + "%");
const Tag = ({ s }: { s: string }) => (
  <span className="tag" style={{ color: ST[s][1] }}>
    {ST[s][0]}
  </span>
);

function save(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const cell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}; // blocks CSV formula injection

function toCsv(r: any) {
  const rows: unknown[][] = [
    ["category", "check", "status", "pass_rate", "page", "text", "element", "target"],
  ];
  for (const c of r.checks) {
    if (!c.evidence.length)
      rows.push([c.category, c.label, c.status, pct(c.ratio), "", "", "", ""]);
    for (const e of c.evidence)
      rows.push([c.category, c.label, c.status, pct(c.ratio), e.page, e.text, e.element, e.target]);
  }
  return rows.map((x) => x.map(cell).join(",")).join("\n");
}

export default function Report({ report: R, demo }: { report: any; demo?: boolean }) {
  const [q, setQ] = useState("");
  const [showShare, setShowShare] = useState(false);
  const host = (() => {
    try {
      return new URL(R.site).hostname;
    } catch {
      return R.site;
    }
  })();
  const slug = host.replace(/[^a-z0-9.-]/gi, "_");
  const pages = R.pages.filter((p: any) =>
    (p.url + " " + p.title).toLowerCase().includes(q.toLowerCase())
  );
  const order: Record<string, number> = { fail: 0, warn: 1 };
  const findings = [...R.findings].sort(
    (a: any, b: any) => order[a.status] - order[b.status] || a.ratio - b.ratio
  );

  // Score celebration effect
  const [showParticles, setShowParticles] = useState(false);
  useEffect(() => {
    if (R.overall >= 80) {
      const t = setTimeout(() => setShowParticles(true), 1000);
      const t2 = setTimeout(() => setShowParticles(false), 3000);
      return () => {
        clearTimeout(t);
        clearTimeout(t2);
      };
    }
  }, [R.overall]);

  return (
    <>
      {demo && (
        <div className="banner" role="note">
          <ShieldCheckIcon size={16} />
          <span>
            <strong>DEMO DATA EVALUATION.</strong> Output of AGENT READY test crawl against a mock web application.
          </span>
        </div>
      )}

      <section id="overview">
        {/* Hero with radial gauge + metrics */}
        <div className="hero-v2">
          <div className="hero-info">
            <span className="hero-eyebrow">COMPREHENSIVE AUDIT REPORT</span>
            <h1>{host}</h1>
            <p className="sub">
              {R.crawl.pagesAnalyzed} crawled pages · {R.crawl.actions} interactive actions · {R.crawl.forms} forms evaluated
            </p>
            <div className="protocol-badges">
              <span className={`proto-badge ${R.crawl.robots ? "found" : ""}`}>
                {R.crawl.robots ? <CheckIcon size={12} /> : null} robots.txt
              </span>
              <span className={`proto-badge ${R.crawl.sitemap ? "found" : ""}`}>
                {R.crawl.sitemap ? <CheckIcon size={12} /> : null} sitemap.xml
              </span>
              <span className={`proto-badge ${R.crawl.llmsTxt ? "found" : ""}`}>
                {R.crawl.llmsTxt ? <CheckIcon size={12} /> : null} llms.txt
              </span>
              <span className={`proto-badge ${R.crawl.agentsTxt ? "found" : ""}`}>
                {R.crawl.agentsTxt ? <CheckIcon size={12} /> : null} agents.txt
              </span>
              <span className={`proto-badge ${R.crawl.mcpJson ? "found" : ""}`}>
                {R.crawl.mcpJson ? <CheckIcon size={12} /> : null} MCP Server
              </span>
            </div>
          </div>
          <div className="hero-visuals">
            <div className="gauge-container">
              <RadialGauge value={R.overall} size={210} />
              {showParticles && (
                <div className="particles" aria-hidden="true">
                  {Array.from({ length: 14 }).map((_, i) => (
                    <span
                      key={i}
                      className="particle"
                      style={{ "--i": i } as React.CSSProperties}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Radar chart container */}
        <div className="radar-container">
          <div className="radar-head">
            <LayersIcon size={18} className="accent-icon" />
            <div>
              <h3>Agent Readiness Vector Graph</h3>
              <p className="sub">Multidimensional balance across all 8 agent capabilities</p>
            </div>
          </div>
          <RadarChart categories={R.categories} size={350} />
        </div>

        {R.crawl.partial && (
          <p className="warnline" role="note">
            <AlertTriangleIcon size={15} /> Partial analysis: the crawl limit was reached before all links were visited.
          </p>
        )}
        {R.crawl.needsRendering.length > 0 && (
          <p className="warnline" role="note">
            <AlertTriangleIcon size={15} /> {R.crawl.needsRendering.length} page(s) appear to require client-side JavaScript rendering.
          </p>
        )}

        {/* Category breakdown */}
        <ul className="cats">
          {R.categories.map((c: any) => (
            <li key={c.category}>
              <details>
                <summary className="row">
                  <span className="cat-title-flex">
                    <CategoryIcon category={c.category} size={16} />
                    <span>{c.category[0] + c.category.slice(1).toLowerCase()}</span>
                  </span>
                  <div className="track">
                    <i style={{ width: `${c.score ?? 0}%`, background: col(c.score) }} />
                  </div>
                  <span className="val">{c.score ?? "n/a"}</span>
                </summary>
                <ul className="checks">
                  {R.checks
                    .filter((k: any) => k.category === c.category)
                    .map((k: any) => (
                      <li key={k.id}>
                        <Tag s={k.status} />
                        <span className="check-label">{k.label}</span>
                        {k.ratio == null ? "" : ` (${pct(k.ratio)} pass rate) · weight ${k.weight}`}
                      </li>
                    ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
        <p className="note">
          {R.note} Each score is a deterministic weighted index of detected checks. Expand any category to see individual test ratios.
        </p>

        {/* Export tools */}
        <div className="tools">
          <button
            className="btn ghost"
            onClick={() => save(`agent-ready-${slug}.json`, JSON.stringify(R, null, 2), "application/json")}
          >
            <FileTextIcon size={14} /> Export JSON
          </button>
          <button className="btn ghost" onClick={() => save(`agent-ready-${slug}.csv`, toCsv(R), "text/csv")}>
            <TableIcon size={14} /> Export CSV
          </button>
          <button className="btn ghost" onClick={() => setShowShare(true)}>
            <ShareIcon size={14} /> Share & Badges
          </button>
          <button className="btn ghost" onClick={() => window.print()}>
            <PrinterIcon size={14} /> Print / PDF
          </button>
        </div>
      </section>

      {/* Findings */}
      <section id="findings">
        <div className="section-title-wrap">
          <AlertTriangleIcon size={22} className="warn-icon" />
          <div>
            <h2>Remediation & Agent Friction Signals</h2>
            <p className="sub">Observable patterns that cause AI agents to misunderstand or fail interacting with your site.</p>
          </div>
        </div>
        {findings.length === 0 && <p className="all-clean-notice">Zero failures detected across all applicable rules.</p>}
        {findings.map((f: any) => (
          <details className="f" key={f.id}>
            <summary>
              <Tag s={f.status} />
              <span>{f.label}</span>
              <span className="meta">
                {f.categories.map((x: string) => x.toLowerCase()).join(", ")} · {pct(f.ratio)} pass
              </span>
            </summary>
            <p className="fix">
              <strong>Remediation instruction: </strong>
              {f.fix}
            </p>
            {f.evidence.map((e: any, i: number) => (
              <pre key={i}>
                {[
                  `Page: ${e.page}`,
                  e.text && `Text: ${e.text}`,
                  e.element && `Element: ${e.element}`,
                  e.target && `Target: ${e.target}`,
                ]
                  .filter(Boolean)
                  .join("\n")}
              </pre>
            ))}
          </details>
        ))}
      </section>

      {/* Fix-it snippets */}
      <FixSnippets findings={findings} />

      {/* Strengths */}
      <section id="good">
        <div className="section-title-wrap">
          <CheckIcon size={22} className="ok-icon" />
          <div>
            <h2>Validated Agent-Ready Capabilities</h2>
            <p className="sub">Confirmed signals that autonomous agents can reliably consume.</p>
          </div>
        </div>
        <ul className="plain strengths-list">
          {R.positives.map((p: any) => (
            <li key={p.id}>
              <CheckIcon size={15} className="hi-icon-ok" /> {p.label}
            </li>
          ))}
          {R.positives.length === 0 && <li>No check passed fully.</li>}
        </ul>
      </section>

      {/* Agent View Simulator */}
      <AgentView report={R} />

      {/* 2027 Agent Protocol Generator */}
      <ProtocolGenerator report={R} />

      {/* Crawl Tree */}
      <section id="crawl-map">
        <div className="section-title-wrap">
          <NetworkIcon size={22} className="accent-icon" />
          <div>
            <h2>Crawl & Architecture Map</h2>
            <p className="sub">Interactive network topology of pages discovered during the crawl.</p>
          </div>
        </div>
        <CrawlTree pages={R.pages} skipped={R.crawl.skipped} origin={R.site} />
      </section>

      {/* Head-to-head Comparison */}
      <section id="compare">
        <CompareView currentReport={R} />
      </section>

      {/* Pages table */}
      <section id="pages">
        <div className="section-title-wrap">
          <FileTextIcon size={22} className="accent-icon" />
          <div>
            <h2>Indexed Pages Directory</h2>
            <p className="sub">Detailed breakdown of HTML landmarks and metadata per crawled page.</p>
          </div>
        </div>
        <div className="page-filter-bar">
          <SearchIcon size={16} className="search-icon-filter" />
          <input
            id="pq"
            className="search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by URL pathname or page title..."
          />
        </div>
        <div className="tw">
          <table>
            <thead>
              <tr>
                <th>URL Path</th>
                <th>Title</th>
                <th>Depth</th>
                <th>Actions</th>
                <th>Forms</th>
                <th>Structured Data Schemas</th>
              </tr>
            </thead>
            <tbody>
              {pages.map((p: any) => {
                const u = (() => {
                  try {
                    return new URL(p.url);
                  } catch {
                    return { pathname: p.url, search: "" };
                  }
                })();
                return (
                  <tr key={p.url}>
                    <td>
                      <code>{u.pathname + u.search}</code>
                    </td>
                    <td>{p.title || <span className="dim-text">(none)</span>}</td>
                    <td>Depth {p.depth}</td>
                    <td>{p.actions}</td>
                    <td>{p.forms}</td>
                    <td>
                      {p.schemaTypes?.length ? (
                        <span className="schema-tag-list">{p.schemaTypes.join(", ")}</span>
                      ) : (
                        <span className="dim-text">none</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {R.crawl.skipped?.length > 0 && (
          <div className="skipped-pages-box">
            <h3 style={{ marginTop: 28, fontSize: "1rem" }}>Skipped URLs During Crawl</h3>
            <ul className="plain">
              {R.crawl.skipped.map((s: any, i: number) => (
                <li key={i}>
                  <AlertTriangleIcon size={13} className="warn-icon" />
                  <code>{s.url}</code>: {s.reason}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Share / Badge Modal */}
      {showShare && <ShareModal report={R} onClose={() => setShowShare(false)} />}
    </>
  );
}
