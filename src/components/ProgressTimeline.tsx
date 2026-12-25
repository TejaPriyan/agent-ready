"use client";
import React from "react";
import {
  SearchIcon,
  RobotIcon,
  NetworkIcon,
  FileTextIcon,
  LinkIcon,
  CompassIcon,
  LayersIcon,
  LightbulbIcon,
  ZapIcon,
  FormIcon,
  DatabaseIcon,
  AccessibilityIcon,
  CpuIcon,
  CheckIcon,
} from "./Icons";

function StageIcon({ stage, size = 15 }: { stage: string; size?: number }) {
  switch (stage) {
    case "VALIDATING URL":
      return <SearchIcon size={size} />;
    case "CHECKING CRAWL POLICY":
      return <RobotIcon size={size} />;
    case "DISCOVERING PAGES":
      return <NetworkIcon size={size} />;
    case "PARSING STRUCTURE":
      return <FileTextIcon size={size} />;
    case "CHECKING AGENT PROTOCOLS":
      return <LinkIcon size={size} />;
    case "EVALUATING DISCOVERABILITY":
      return <CompassIcon size={size} />;
    case "EVALUATING STRUCTURE":
      return <LayersIcon size={size} />;
    case "EVALUATING SEMANTIC CLARITY":
      return <LightbulbIcon size={size} />;
    case "EVALUATING ACTIONS":
      return <ZapIcon size={size} />;
    case "EVALUATING FORMS":
      return <FormIcon size={size} />;
    case "EVALUATING MACHINE DATA":
      return <DatabaseIcon size={size} />;
    case "EVALUATING ACCESSIBILITY":
      return <AccessibilityIcon size={size} />;
    case "EVALUATING AGENT PROTOCOLS":
      return <CpuIcon size={size} />;
    default:
      return <CpuIcon size={size} />;
  }
}

/** Precision progress timeline with clean SVG stage icons and live crawl stage notifications */
export default function ProgressTimeline({ stages, currentUrl }: { stages: string[]; currentUrl: string }) {
  if (!stages.length) return null;

  return (
    <div
      className="timeline"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={14}
      aria-valuenow={stages.length}
      aria-label="Analysis progress"
    >
      <div className="timeline-track">
        {stages.map((stage, i) => {
          const isActive = i === stages.length - 1;
          const isDone = i < stages.length - 1;
          const label = stage.replace(/^EVALUATING /, "").toLowerCase();

          return (
            <div key={stage} className={`timeline-step ${isActive ? "active" : ""} ${isDone ? "done" : ""}`}>
              <div className="timeline-connector" />
              <div className="timeline-node">
                <span className="timeline-icon">
                  {isDone ? <CheckIcon size={14} /> : <StageIcon stage={stage} size={14} />}
                </span>
              </div>
              <div className="timeline-label">
                {label}
                {isActive && stage === "PARSING STRUCTURE" && currentUrl && (
                  <span className="timeline-url">
                    {(() => {
                      try {
                        return new URL(currentUrl).pathname;
                      } catch {
                        return "";
                      }
                    })()}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
