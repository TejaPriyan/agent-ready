"use client";
import { useEffect, useState } from "react";
import {
  RobotIcon,
  FileTextIcon,
  ZapIcon,
  FormIcon,
  DatabaseIcon,
  CheckIcon,
  XIcon,
  AlertTriangleIcon,
} from "./Icons";

/** Agent View Simulator — shows what an AI agent "sees" on a page: extracted text, actions, and forms */
export default function AgentView({ report }: { report: any }) {
  const [selectedPage, setSelectedPage] = useState(0);
  const [activeTab, setActiveTab] = useState<"text" | "actions" | "forms" | "data">("text");

  useEffect(() => {
    setSelectedPage(0);
  }, [report]);

  if (!report.pages?.length) return null;

  const safeIdx = Math.min(selectedPage, report.pages.length - 1);
  const page = report.pages[safeIdx];
  const pageDetail = report._pageDetails?.[safeIdx];

  return (
    <section id="agent-view" className="agent-view">
      <div className="av-header-wrap">
        <RobotIcon size={22} className="accent-icon" />
        <div>
          <h2>Agent View Simulator</h2>
          <p className="sub">
            What an autonomous AI agent perceives when inspecting this page — semantic landmarks,
            functional controls, and machine contracts.
          </p>
        </div>
      </div>

      <div className="av-controls">
        <label className="lb" htmlFor="av-page">
          Target Analyzed Page:
        </label>
        <select
          id="av-page"
          className="av-select"
          value={safeIdx}
          onChange={(e) => setSelectedPage(Number(e.target.value))}
        >
          {report.pages.map((p: any, i: number) => (
            <option key={i} value={i}>
              {(() => {
                try {
                  return new URL(p.url).pathname;
                } catch {
                  return p.url;
                }
              })()}
            </option>
          ))}
        </select>
      </div>

      <div className="av-tabs">
        <button
          className={`av-tab ${activeTab === "text" ? "active" : ""}`}
          onClick={() => setActiveTab("text")}
        >
          <FileTextIcon size={15} /> Content & Landmarks
        </button>
        <button
          className={`av-tab ${activeTab === "actions" ? "active" : ""}`}
          onClick={() => setActiveTab("actions")}
        >
          <ZapIcon size={15} /> Actions ({page.actions})
        </button>
        <button
          className={`av-tab ${activeTab === "forms" ? "active" : ""}`}
          onClick={() => setActiveTab("forms")}
        >
          <FormIcon size={15} /> Forms ({page.forms})
        </button>
        <button
          className={`av-tab ${activeTab === "data" ? "active" : ""}`}
          onClick={() => setActiveTab("data")}
        >
          <DatabaseIcon size={15} /> Schema & Protocols
        </button>
      </div>

      <div className="av-panel">
        {activeTab === "text" && (
          <div className="av-text">
            <div className="av-meta">
              <div>
                <strong>Title:</strong>{" "}
                {page.title || (
                  <span className="av-missing">
                    <AlertTriangleIcon size={12} /> Missing
                  </span>
                )}
              </div>
              <div>
                <strong>Canonical URL:</strong>{" "}
                {pageDetail?.canonical ? (
                  <code>{pageDetail.canonical}</code>
                ) : (
                  <span className="av-missing">
                    <AlertTriangleIcon size={12} /> Not declared
                  </span>
                )}
              </div>
              <div>
                <strong>Language Attribute:</strong>{" "}
                {pageDetail?.lang ? (
                  <code>lang=&quot;{pageDetail.lang}&quot;</code>
                ) : (
                  <span className="av-missing">
                    <AlertTriangleIcon size={12} /> Not declared
                  </span>
                )}
              </div>
              <div>
                <strong>Crawl Depth:</strong> Depth {page.depth}
              </div>
            </div>
            <div className="av-landmarks">
              <h4>Landmark Hierarchy</h4>
              <pre className="av-tree">
                {[
                  `[html]${pageDetail?.lang ? ` lang="${pageDetail.lang}"` : ""}`,
                  `  ├── [header]${
                    pageDetail?.landmarks?.header
                      ? ` count=${pageDetail.landmarks.header}`
                      : " (missing)"
                  }`,
                  `  ├── [nav]${
                    pageDetail?.landmarks?.nav
                      ? ` count=${pageDetail.landmarks.nav}`
                      : " (missing)"
                  }`,
                  `  ├── [main]${
                    pageDetail?.landmarks?.main
                      ? ` count=${pageDetail.landmarks.main}`
                      : " (missing)"
                  }`,
                  `  │   └── [h1] "${pageDetail?.h1Text || page.title || "(no h1 declared)"}"`,
                  `  └── [footer]${
                    pageDetail?.landmarks?.footer
                      ? ` count=${pageDetail.landmarks.footer}`
                      : " (missing)"
                  }`,
                ].join("\n")}
              </pre>
            </div>
          </div>
        )}

        {activeTab === "actions" && (
          <div className="av-actions">
            <p className="av-count">
              {page.actions} interactive control{page.actions !== 1 ? "s" : ""} evaluated
            </p>
            {pageDetail?.actions?.length ? (
              <table className="av-table">
                <thead>
                  <tr>
                    <th>Element Type</th>
                    <th>Accessible Label</th>
                    <th>Destination / Target</th>
                    <th>Native Control?</th>
                  </tr>
                </thead>
                <tbody>
                  {pageDetail.actions.slice(0, 20).map((a: any, i: number) => (
                    <tr key={i} className={!a.native ? "av-warn-row" : ""}>
                      <td>
                        <span className={`av-type-badge ${a.type}`}>{a.type}</span>
                      </td>
                      <td>{a.label || <span className="av-missing">unlabeled</span>}</td>
                      <td className="av-target">
                        {a.target
                          ? (() => {
                              try {
                                return new URL(a.target).pathname;
                              } catch {
                                return a.target;
                              }
                            })()
                          : "—"}
                      </td>
                      <td>
                        {a.native ? (
                          <span className="av-tag-pass">
                            <CheckIcon size={12} /> Native
                          </span>
                        ) : (
                          <span className="av-missing">
                            <XIcon size={12} /> div/span
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="av-empty">
                Action details are populated on a live URL crawl.
              </p>
            )}
          </div>
        )}

        {activeTab === "forms" && (
          <div className="av-forms">
            <p className="av-count">
              {page.forms} form{page.forms !== 1 ? "s" : ""} detected
            </p>
            {pageDetail?.forms?.length ? (
              pageDetail.forms.map((f: any, i: number) => (
                <div key={i} className="av-form-card">
                  <div className="av-form-header">
                    <strong>Form #{i + 1}</strong>
                    <code>
                      {f.method?.toUpperCase()} {f.action || "(no action)"}
                    </code>
                  </div>
                  <div className="av-form-details">
                    <div>
                      {f.fields} field{f.fields !== 1 ? "s" : ""}
                    </div>
                    <div>
                      {f.unlabeled?.length ? (
                        <span className="av-missing">
                          <AlertTriangleIcon size={12} /> {f.unlabeled.length} unlabeled
                        </span>
                      ) : (
                        <span className="av-tag-pass">
                          <CheckIcon size={12} /> All labeled
                        </span>
                      )}
                    </div>
                    <div>
                      {f.hasSubmit ? (
                        <span className="av-tag-pass">
                          <CheckIcon size={12} /> Has submit
                        </span>
                      ) : (
                        <span className="av-missing">
                          <AlertTriangleIcon size={12} /> No submit button
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="av-empty">
                {page.forms === 0 ? "No forms detected on this page." : "Form details available on live audit."}
              </p>
            )}
          </div>
        )}

        {activeTab === "data" && (
          <div className="av-data">
            <h4>Structured Data (JSON-LD / Microdata)</h4>
            {page.schemaTypes?.length ? (
              <div className="av-schema-types">
                {page.schemaTypes.map((t: string, i: number) => (
                  <span key={i} className="av-schema-badge">
                    {t}
                  </span>
                ))}
              </div>
            ) : (
              <p className="av-missing">
                <AlertTriangleIcon size={14} /> No structured data schemas detected on this page.
                Autonomous agents rely on JSON-LD to understand entity relationships.
              </p>
            )}

            <h4 style={{ marginTop: 24 }}>Site-Wide Agent Protocol Signals</h4>
            <div className="av-protocol-list">
              {[
                { name: "robots.txt", found: !!report.crawl?.robots },
                { name: "sitemap.xml", found: !!report.crawl?.sitemap },
                { name: "llms.txt", found: !!report.crawl?.llmsTxt },
                { name: "agents.txt", found: !!report.crawl?.agentsTxt },
                { name: ".well-known/mcp.json", found: !!report.crawl?.mcpJson },
              ].map((proto) => (
                <div key={proto.name} className="av-protocol-item">
                  <span className={proto.found ? "av-found" : "av-missing"}>
                    {proto.found ? <CheckIcon size={13} /> : <XIcon size={13} />}
                    <span style={{ marginLeft: 6 }}>{proto.name}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
