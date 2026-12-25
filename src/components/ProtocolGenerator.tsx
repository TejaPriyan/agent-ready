"use client";
import { useState } from "react";
import {
  CpuIcon,
  DownloadIcon,
  CopyIcon,
  CheckIcon,
  LightbulbIcon,
  FileTextIcon,
} from "./Icons";

interface ProtocolGeneratorProps {
  report: any;
}

export default function ProtocolGenerator({ report }: ProtocolGeneratorProps) {
  const host = (() => {
    try {
      return new URL(report.site).hostname;
    } catch {
      return report.site;
    }
  })();
  const origin = report.site;
  const siteTitle = report.pages?.[0]?.title || host;

  // Generate llms.txt
  const llmsTxtContent = [
    `# ${siteTitle}`,
    `> Machine-readable summary and index for LLM agents visiting ${host}.`,
    "",
    "## Overview",
    `This website exposes ${report.crawl?.pagesAnalyzed || 1} indexed pages and ${report.crawl?.actions || 0} interactive actions.`,
    "AI agents are welcome to consume public documentation, product pages, and read-only content.",
    "",
    "## Core Pages",
    ...(report.pages || []).slice(0, 8).map((p: any) => {
      let pathname = "/";
      try {
        pathname = new URL(p.url).pathname;
      } catch {
        pathname = p.url;
      }
      return `- [${p.title || pathname}](${p.url}): ${pathname === "/" ? "Main landing page" : "Subpage"}`;
    }),
    "",
    "## Guidelines for LLM Agents",
    "- Cite sources using the canonical URLs provided in page metadata.",
    "- Do not submit unsolicited forms or repetitive destructive actions.",
    "- Respect rate limits specified in /agents.txt.",
    "",
    "## Protocol References",
    `- Sitemap: ${origin}/sitemap.xml`,
    `- Agent Policy: ${origin}/agents.txt`,
    `- MCP Manifest: ${origin}/.well-known/mcp.json`,
  ].join("\n");

  // Generate agents.txt
  const agentsTxtContent = [
    "# agents.txt — Autonomous Agent Policy",
    `# Policy declaration for ${host}`,
    "",
    "User-agent: *",
    "Allow: /",
    "Disallow: /checkout/payment",
    "Disallow: /account/settings",
    "Disallow: /admin",
    "",
    "# Agent interaction directives",
    "Rate-limit: 10 requests/minute",
    "Max-concurrency: 2",
    "Form-submission: prohibited-without-confirmation",
    `Contact: security@${host}`,
  ].join("\n");

  // Generate mcp.json
  const mcpJsonContent = JSON.stringify(
    {
      $schema: "https://modelcontextprotocol.io/schema/server.json",
      name: `${host}-mcp-server`,
      version: "1.0.0",
      description: `Model Context Protocol capabilities manifest for ${host}`,
      endpoints: {
        sse: `${origin}/api/mcp/sse`,
        messages: `${origin}/api/mcp/messages`,
      },
      tools: [
        {
          name: "search_content",
          description: `Search pages and documentation indexed on ${host}`,
          parameters: {
            type: "object",
            properties: {
              query: { type: "string", description: "Search terms or phrase" },
            },
            required: ["query"],
          },
        },
        {
          name: "get_page_content",
          description: "Retrieve clean structured text content for a specific URL",
          parameters: {
            type: "object",
            properties: {
              url: { type: "string", description: "Target URL to inspect" },
            },
            required: ["url"],
          },
        },
      ],
      resources: [
        {
          uri: `${origin}/llms.txt`,
          name: "Site LLM Index",
          mimeType: "text/plain",
        },
      ],
    },
    null,
    2
  );

  const [activeTab, setActiveTab] = useState<"llms" | "agents" | "mcp">("llms");
  const [copied, setCopied] = useState<string | null>(null);

  const files = {
    llms: {
      name: "llms.txt",
      content: llmsTxtContent,
      badge: "LLM Index",
    },
    agents: {
      name: "agents.txt",
      content: agentsTxtContent,
      badge: "Agent Policy",
    },
    mcp: {
      name: "mcp.json",
      content: mcpJsonContent,
      badge: "MCP Server",
    },
  };

  const currentFile = files[activeTab];

  function copy(text: string, tab: string) {
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopied(tab);
        setTimeout(() => setCopied(null), 2000);
      })
      .catch(() => undefined);
  }

  function download(filename: string, text: string, type: string) {
    const blob = new Blob([text], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadAll() {
    download("llms.txt", llmsTxtContent, "text/plain");
    setTimeout(() => download("agents.txt", agentsTxtContent, "text/plain"), 300);
    setTimeout(() => download("mcp.json", mcpJsonContent, "application/json"), 600);
  }

  return (
    <section id="protocol-generator" className="proto-gen-section">
      <div className="proto-gen-header">
        <div className="header-title-flex">
          <CpuIcon size={22} className="accent-icon" />
          <div>
            <h2>Agent Protocol Generator</h2>
            <p className="sub">
              Synthesize machine-readable standard protocols tailored to{" "}
              <strong>{host}</strong> based on detected endpoints and interactions.
            </p>
          </div>
        </div>
        <button className="btn ghost" onClick={downloadAll}>
          <DownloadIcon size={14} /> Download Manifests (3 files)
        </button>
      </div>

      <div className="proto-tabs">
        {(["llms", "agents", "mcp"] as const).map((tab) => (
          <button
            key={tab}
            className={`proto-tab ${activeTab === tab ? "active" : ""}`}
            onClick={() => setActiveTab(tab)}
          >
            <span>{files[tab].name}</span>
            <span className="proto-tab-badge">{files[tab].badge}</span>
          </button>
        ))}
      </div>

      <div className="proto-body">
        <div className="proto-bar">
          <div className="proto-meta">
            <strong>Target path:</strong>{" "}
            <code>
              {activeTab === "mcp" ? `/.well-known/${currentFile.name}` : `/${currentFile.name}`}
            </code>
          </div>
          <div className="proto-actions">
            <button
              className="btn small ghost"
              onClick={() => copy(currentFile.content, activeTab)}
            >
              {copied === activeTab ? (
                <>
                  <CheckIcon size={13} /> Copied!
                </>
              ) : (
                <>
                  <CopyIcon size={13} /> Copy
                </>
              )}
            </button>
            <button
              className="btn small"
              onClick={() =>
                download(
                  currentFile.name,
                  currentFile.content,
                  activeTab === "mcp" ? "application/json" : "text/plain"
                )
              }
            >
              <DownloadIcon size={13} /> Download
            </button>
          </div>
        </div>

        <pre className="proto-code">
          <code>{currentFile.content}</code>
        </pre>

        <div className="proto-footer-tip">
          <LightbulbIcon size={15} />
          <span>
            <strong>Deployment instruction:</strong> Save this file in your site&apos;s{" "}
            <code>public/</code> directory to be served at{" "}
            <code>
              {origin}
              {activeTab === "mcp" ? `/.well-known/mcp.json` : `/${currentFile.name}`}
            </code>
            .
          </span>
        </div>
      </div>
    </section>
  );
}
