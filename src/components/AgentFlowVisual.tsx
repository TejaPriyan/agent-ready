"use client";
import React from "react";
import { CompassIcon, CpuIcon, LayersIcon, ZapIcon, ShieldCheckIcon, CheckIcon } from "./Icons";

export default function AgentFlowVisual() {
  const steps = [
    {
      num: "01",
      title: "Discovery & Crawl Policy",
      icon: <CompassIcon size={20} />,
      badges: ["robots.txt", "sitemap.xml", "SSR HTML"],
      status: "Validating Crawler Rules",
      desc: "Bots find entrypoints via canonical URLs without hitting bot-traps.",
    },
    {
      num: "02",
      title: "Agent Protocol Handshake",
      icon: <CpuIcon size={20} />,
      badges: ["llms.txt", "agents.txt", "MCP Server"],
      status: "Machine Indexing",
      desc: "Machine-readable directives clarify licensing, tools, and context scopes.",
    },
    {
      num: "03",
      title: "Semantic DOM Architecture",
      icon: <LayersIcon size={20} />,
      badges: ["<main>", "JSON-LD", "H1-H6 Tree"],
      status: "Syntactic Clarity",
      desc: "Semantic landmarks and schema structures isolate signal from noisy layout.",
    },
    {
      num: "04",
      title: "Action Execution Layer",
      icon: <ZapIcon size={20} />,
      badges: ["Native <button>", "Aria-Labels", "Form Fields"],
      status: "Deterministic Execution",
      desc: "Autonomous agents trigger interactions with unambiguous intents.",
    },
  ];

  return (
    <div id="pipeline" className="agent-flow-container">
      <div className="agent-flow-header">
        <div className="agent-flow-tag">
          <ShieldCheckIcon size={14} />
          <span>AUTONOMOUS AGENT PIPELINE ARCHITECTURE</span>
        </div>
        <h2>How AI Agents Perceive &amp; Navigate Web Applications</h2>
      </div>

      <div className="agent-flow-grid">
        {steps.map((s, idx) => (
          <div key={s.num} className="agent-flow-card">
            <div className="flow-card-glow" />
            <div className="flow-card-top">
              <span className="flow-num">{s.num}</span>
              <div className="flow-icon-wrap">{s.icon}</div>
              <span className="flow-status">
                <CheckIcon size={12} /> {s.status}
              </span>
            </div>
            <h3>{s.title}</h3>
            <p className="flow-desc">{s.desc}</p>
            <div className="flow-badges">
              {s.badges.map((b) => (
                <span key={b} className="flow-badge-item">
                  {b}
                </span>
              ))}
            </div>
            {idx < steps.length - 1 && (
              <div className="flow-connector-arrow" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
