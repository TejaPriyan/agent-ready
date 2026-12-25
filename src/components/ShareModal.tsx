"use client";
import { useEffect, useState } from "react";
import { ShareIcon, PrinterIcon, XIcon, CheckIcon } from "./Icons";

interface ShareModalProps {
  report: any;
  onClose: () => void;
}

export default function ShareModal({ report, onClose }: ShareModalProps) {
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const host = (() => {
    try {
      return new URL(report.site).hostname;
    } catch {
      return report.site;
    }
  })();
  const score = report.overall ?? 0;
  const color = score >= 80 ? "10b981" : score >= 50 ? "f59e0b" : "f43f5e";

  const badgeMd = `[![Agent Ready Score](https://img.shields.io/badge/Agent_Ready-${score}%2F100-${color}?style=flat-square&logo=robot&logoColor=white)](${report.site})`;
  const badgeHtml = `<a href="${report.site}" target="_blank" rel="noopener noreferrer"><img src="https://img.shields.io/badge/Agent_Ready-${score}%2F100-${color}?style=flat-square" alt="Agent Ready Score: ${score}/100" /></a>`;

  function copyText(text: string, id: string) {
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopied(id);
        setTimeout(() => setCopied(null), 2000);
      })
      .catch(() => undefined);
  }

  function handlePrint() {
    onClose();
    setTimeout(() => window.print(), 300);
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="modal-title-flex">
            <ShareIcon size={18} className="accent-icon" />
            <h3 id="share-modal-title">Share &amp; Export Audit: {host}</h3>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close modal">
            <XIcon size={16} />
          </button>
        </div>

        <div className="modal-body">
          {/* Quick Print Action */}
          <div className="modal-section highlight-box">
            <div>
              <div className="pdf-title-flex">
                <PrinterIcon size={16} />
                <strong>Printable PDF Audit Report</strong>
              </div>
              <p className="small">Generate an executive print-ready PDF formatted with charts and remediation checklist.</p>
            </div>
            <button className="btn" onClick={handlePrint}>
              Print / Save PDF
            </button>
          </div>

          {/* Badge Preview */}
          <div className="modal-section">
            <label className="lb">Live Markdown Badge</label>
            <p className="small">Display your agent-readiness score on your GitHub README or site footer:</p>
            <div className="badge-preview">
              <span className="badge-chip" style={{ borderColor: `#${color}` }}>
                <span className="badge-chip-label">Agent Ready</span>
                <span className="badge-chip-val" style={{ background: `#${color}` }}>
                  {score}/100
                </span>
              </span>
            </div>
            <div className="code-copy-box">
              <code>{badgeMd}</code>
              <button
                className="btn small ghost"
                onClick={() => copyText(badgeMd, "md")}
              >
                {copied === "md" ? (
                  <>
                    <CheckIcon size={12} /> Copied
                  </>
                ) : (
                  "Copy"
                )}
              </button>
            </div>
          </div>

          {/* HTML Embed */}
          <div className="modal-section">
            <label className="lb">HTML Embed</label>
            <div className="code-copy-box">
              <code>{badgeHtml}</code>
              <button
                className="btn small ghost"
                onClick={() => copyText(badgeHtml, "html")}
              >
                {copied === "html" ? (
                  <>
                    <CheckIcon size={12} /> Copied
                  </>
                ) : (
                  "Copy"
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
