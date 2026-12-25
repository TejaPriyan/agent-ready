"use client";
import { useEffect, useRef, useState } from "react";
import Report from "@/components/Report";
import ProgressTimeline from "@/components/ProgressTimeline";
import ThemeToggle from "@/components/ThemeToggle";
import CompareView from "@/components/CompareView";
import AgentFlowVisual from "@/components/AgentFlowVisual";
import demoReport from "@/data/demo-report.json";
import {
  RobotIcon,
  CompassIcon,
  LayersIcon,
  LightbulbIcon,
  ZapIcon,
  FormIcon,
  DatabaseIcon,
  AccessibilityIcon,
  CpuIcon,
  SearchIcon,
  SwordsIcon,
  SparklesIcon,
  FileTextIcon,
  LinkIcon,
  WrenchIcon,
} from "@/components/Icons";

const FAQ_ITEMS = [
  {
    q: "Does AGENT READY use an LLM to guess my score?",
    a: "No. Every check is 100% deterministic HTML, HTTP, and protocol inspection with concrete page-level evidence and reproducible weighted scoring.",
  },
  {
    q: "Which agentic web protocols does AGENT READY check?",
    a: "It verifies /robots.txt, /sitemap.xml, /llms.txt, /agents.txt, and /.well-known/mcp.json alongside Schema.org JSON-LD and Open Graph metadata.",
  },
  {
    q: "How does AGENT READY protect against SSRF and unsafe crawling?",
    a: "DNS answers are checked against private, loopback, link-local, and CGNAT ranges at lookup and connect time, ports are restricted to 80/443, payloads are capped at 2 MB, and robots.txt is honored.",
  },
  {
    q: "Can AGENT READY generate missing llms.txt, agents.txt, and mcp.json files?",
    a: "Yes. Every audit report includes a Protocol Generator that synthesizes tailored llms.txt, agents.txt, and mcp.json starter files ready to copy or download.",
  },
];

export default function Home() {
  const [url, setUrl] = useState("");
  const [stages, setStages] = useState<string[]>([]);
  const [last, setLast] = useState("");
  const [report, setReport] = useState<any>(null);
  const [isDemo, setDemo] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [landingMode, setLandingMode] = useState<"audit" | "battle">("audit");
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  function processMessage(line: string) {
    const trimmed = line.trim();
    if (!trimmed) return;
    const m = JSON.parse(trimmed);
    if (m.type === "stage") {
      setStages((s) => (s.includes(m.stage) ? s : [...s, m.stage]));
      if (m.url) setLast(m.url);
    }
    if (m.type === "result") setReport(m.report);
    if (m.type === "error") setError(m.message);
  }

  async function run(e: React.FormEvent) {
    e.preventDefault();
    let target = url.trim();
    if (!target) return;
    if (!/^https?:\/\//i.test(target)) {
      target = "https://" + target;
      setUrl(target);
    }
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    setBusy(true);
    setError("");
    setReport(null);
    setDemo(false);
    setStages([]);
    setLast("");
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: target }),
        signal: ctrl.signal,
      });
      if (!res.body || !res.ok) {
        throw new Error(
          (await res.json().catch(() => ({}))).error ??
            "The website could not be analyzed."
        );
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop()!;
        for (const l of lines) processMessage(l);
      }
      buf += dec.decode();
      if (buf.trim()) {
        for (const l of buf.split("\n")) processMessage(l);
      }
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return;
      setError(
        err instanceof TypeError
          ? "Could not reach the AGENT READY server. No analysis was performed."
          : (err as Error).message
      );
    } finally {
      if (abortRef.current === ctrl) {
        setBusy(false);
      }
    }
  }

  const reset = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setBusy(false);
    setReport(null);
    setDemo(false);
    setError("");
    setStages([]);
    setLast("");
  };

  return (
    <>
      <header className="top">
        <div className="bar">
          <button type="button" className="brand brand-btn" onClick={reset} aria-label="AGENT READY home">
            <span className="brand-icon-box">
              <RobotIcon size={18} />
            </span>
            <span className="brand-text">AGENT READY</span>
          </button>
          {isDemo && <span className="demo">DEMO DATA</span>}
          <ThemeToggle />
          {report ? (
            <nav aria-label="Report sections">
              <a href="#overview">Overview</a>
              <a href="#findings">Findings</a>
              <a href="#fixes">Fixes</a>
              <a href="#good">Strengths</a>
              <a href="#agent-view">Agent View</a>
              <a href="#protocol-generator">Protocols</a>
              <a href="#crawl-map">Crawl Map</a>
              <a href="#compare">Compare</a>
              <a href="#pages">Pages</a>
              <a
                href="#top"
                onClick={(e) => {
                  e.preventDefault();
                  reset();
                }}
              >
                New analysis
              </a>
            </nav>
          ) : (
            <nav aria-label="Primary navigation">
              <a href="#audit">Site Audit</a>
              <a href="#capabilities">Protocols</a>
              <a href="#pipeline">Architecture</a>
              <a href="#faq">FAQ</a>
              <a href="/llms.txt">llms.txt</a>
            </nav>
          )}
        </div>
      </header>
      <main id="top">
        {report ? (
          <Report report={report} demo={isDemo} />
        ) : (
          <section id="audit">
            <div className="hero-landing">
              <div className="hero-badge-pill">
                <span className="pill-pulse" />
                <span>Deterministic Website Audit · Autonomous Agent Protocols</span>
              </div>
              <h1>
                Is your website ready for the <span className="gradient-text">agentic web</span>?
              </h1>
              <p className="lead">
                Audit semantic landmarks, interactive action clarity, machine-readable manifests,
                and protocols that empower software agents to navigate and act. 100% deterministic
                evidence — zero synthetic hallucination.
              </p>

              <div className="feature-pills">
                <span className="pill">
                  <CompassIcon size={14} /> Discoverability
                </span>
                <span className="pill">
                  <LayersIcon size={14} /> Structure
                </span>
                <span className="pill">
                  <LightbulbIcon size={14} /> Semantics
                </span>
                <span className="pill">
                  <ZapIcon size={14} /> Actions
                </span>
                <span className="pill">
                  <FormIcon size={14} /> Forms
                </span>
                <span className="pill">
                  <DatabaseIcon size={14} /> Machine Data
                </span>
                <span className="pill">
                  <AccessibilityIcon size={14} /> Accessibility
                </span>
                <span className="pill new-pill">
                  <CpuIcon size={14} /> Agent Protocols
                </span>
              </div>

              {/* Mode switch */}
              <div className="landing-mode-switch">
                <button
                  type="button"
                  className={`mode-btn ${landingMode === "audit" ? "active" : ""}`}
                  onClick={() => setLandingMode("audit")}
                >
                  <SearchIcon size={15} /> Single Site Audit
                </button>
                <button
                  type="button"
                  className={`mode-btn ${landingMode === "battle" ? "active" : ""}`}
                  onClick={() => setLandingMode("battle")}
                >
                  <SwordsIcon size={15} /> Head-to-Head Benchmark
                </button>
              </div>

              {landingMode === "audit" ? (
                <>
                  <form
                    className="go"
                    action="/api/analyze"
                    method="post"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void run(e);
                    }}
                  >
                    <label className="lb" htmlFor="u">
                      Target Website URL
                    </label>
                    <div className="input-group">
                      <input
                        id="u"
                        name="url"
                        className="url"
                        type="text"
                        inputMode="url"
                        required
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        placeholder="example.com or https://..."
                        autoComplete="url"
                      />
                      <button type="submit" className="btn" disabled={busy}>
                        {busy ? "Analyzing…" : "Run Agent Audit"}
                      </button>
                    </div>
                    <div className="btns">
                      <button
                        type="button"
                        className="btn ghost"
                        disabled={busy}
                        onClick={() => {
                          setReport(demoReport);
                          setDemo(true);
                          setError("");
                        }}
                      >
                        <SparklesIcon size={14} /> Load Live Demo Audit
                      </button>
                    </div>
                    <p className="small">
                      Public websites only. Deep crawl up to 25 pages (depth 2). Safe SSRF sandbox.
                    </p>
                  </form>

                  <div id="capabilities" className="new-checks">
                    <div className="new-checks-title">
                      <CpuIcon size={18} className="accent-icon" />
                      <h2>Next-Gen Agentic Protocol Capabilities</h2>
                    </div>
                    <div className="new-checks-grid">
                      <div className="new-check-card">
                        <div className="card-icon-bubble">
                          <FileTextIcon size={18} />
                        </div>
                        <strong>llms.txt Protocol</strong>
                        <p>Evaluates curated markdown instructions and routing maps for LLM agents</p>
                      </div>
                      <div className="new-check-card">
                        <div className="card-icon-bubble">
                          <RobotIcon size={18} />
                        </div>
                        <strong>agents.txt Policy</strong>
                        <p>Inspects machine-readable agent interaction permissions and rate limits</p>
                      </div>
                      <div className="new-check-card">
                        <div className="card-icon-bubble">
                          <LinkIcon size={18} />
                        </div>
                        <strong>MCP Tool Manifest</strong>
                        <p>Validates Model Context Protocol endpoints for tool discovery and actions</p>
                      </div>
                      <div className="new-check-card">
                        <div className="card-icon-bubble">
                          <WrenchIcon size={18} />
                        </div>
                        <strong>Fix-It Code Generator</strong>
                        <p>Instant copy-paste code snippets to remediate any audit finding</p>
                      </div>
                    </div>
                  </div>

                  {/* Architectural Pipeline Visualization */}
                  <AgentFlowVisual />

                  {/* Frequently Asked Questions */}
                  <div id="faq" className="faq-section">
                    <div className="new-checks-title">
                      <LightbulbIcon size={18} className="accent-icon" />
                      <h2>Frequently Asked Questions</h2>
                    </div>
                    <div className="faq-grid">
                      {FAQ_ITEMS.map((item) => (
                        <article key={item.q} className="faq-card">
                          <h3>{item.q}</h3>
                          <p>{item.a}</p>
                        </article>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div style={{ marginTop: 24, textAlign: "left" }}>
                  <CompareView />
                  <div style={{ textAlign: "center", marginTop: 28 }}>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        setReport(demoReport);
                        setDemo(true);
                      }}
                    >
                      Audit Your Site &amp; Compare
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div aria-live="polite">
              {error && (
                <p role="alert" className="err">
                  {error}
                </p>
              )}
              {busy && <ProgressTimeline stages={stages} currentUrl={last} />}
            </div>
          </section>
        )}
      </main>
      <footer className="site-footer">
        <div className="site-footer-inner">
          <span>© {new Date().getFullYear()} AGENT READY · Deterministic Agentic Web Auditor</span>
          <div className="site-footer-links">
            <a href="/llms.txt">llms.txt</a>
            <a href="/agents.txt">agents.txt</a>
            <a href="/.well-known/mcp.json">mcp.json</a>
            <a href="/sitemap.xml">sitemap.xml</a>
            <a href="https://github.com/TejaPriyan/agent-ready" target="_blank" rel="noopener noreferrer">
              GitHub Repository
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
