"use client";
import { useEffect, useRef, useState } from "react";
import { NetworkIcon, LayersIcon, CheckIcon, AlertTriangleIcon, FileTextIcon, SearchIcon, XIcon } from "./Icons";

interface Node {
  id: string;
  url: string;
  depth: number;
  status: "ok" | "skipped";
  reason?: string;
  title?: string;
  actions?: number;
  forms?: number;
}

interface CrawlTreeProps {
  pages: { url: string; title: string; depth: number; actions?: number; forms?: number }[];
  skipped: { url: string; reason: string }[];
  origin: string;
}

/** High-fidelity Crawl Map & Architecture Visualizer with Network Topology & Hierarchical Tree modes */
export default function CrawlTree({ pages, skipped, origin }: CrawlTreeProps) {
  const [viewMode, setViewMode] = useState<"graph" | "tree">("graph");
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const selectedNodeRef = useRef<Node | null>(null);
  const redrawRef = useRef<(() => void) | null>(null);
  const [searchFilter, setSearchFilter] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const nodesRef = useRef<(Node & { x: number; y: number; vx: number; vy: number; radius: number })[]>([]);
  const animFrameRef = useRef<number>(0);

  useEffect(() => {
    selectedNodeRef.current = selectedNode;
    redrawRef.current?.();
  }, [selectedNode]);

  // Prepare normalized node list
  const allNodes: Node[] = [];
  const seen = new Set<string>();

  for (const p of pages) {
    if (seen.has(p.url)) continue;
    seen.add(p.url);
    allNodes.push({
      id: p.url,
      url: p.url,
      depth: p.depth,
      status: "ok",
      title: p.title,
      actions: p.actions,
      forms: p.forms,
    });
  }

  for (const s of skipped) {
    if (seen.has(s.url)) continue;
    seen.add(s.url);
    allNodes.push({
      id: s.url,
      url: s.url,
      depth: 2,
      status: "skipped",
      reason: s.reason,
    });
  }

  // Canvas Force Network Graph
  useEffect(() => {
    if (viewMode !== "graph") return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const w = container.clientWidth || 800;
    const h = 420;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    const ctx = canvas.getContext("2d")!;
    ctx.scale(dpr, dpr);

    // Initial positions around center
    const simNodes = allNodes.map((n, i) => {
      const angle = (i / Math.max(1, allNodes.length)) * Math.PI * 2;
      const dist = n.depth === 0 ? 0 : n.depth === 1 ? 110 : 180;
      return {
        ...n,
        x: w / 2 + Math.cos(angle) * dist + (Math.random() - 0.5) * 40,
        y: h / 2 + Math.sin(angle) * dist + (Math.random() - 0.5) * 40,
        vx: 0,
        vy: 0,
        radius: n.depth === 0 ? 12 : n.status === "skipped" ? 7 : 8,
      };
    });
    nodesRef.current = simNodes;

    // Build edges (depth d to d-1 by URL parent path)
    const edges: [number, number][] = [];
    for (let i = 0; i < simNodes.length; i++) {
      if (simNodes[i].depth === 0) continue;
      try {
        const pathParts = new URL(simNodes[i].url).pathname.split("/").filter(Boolean);
        pathParts.pop();
        const parentPath = "/" + pathParts.join("/");
        let pIdx = simNodes.findIndex(
          (m) => m.depth < simNodes[i].depth && new URL(m.url).pathname === (parentPath || "/")
        );
        if (pIdx < 0) pIdx = simNodes.findIndex((m) => m.depth === 0);
        if (pIdx >= 0 && pIdx !== i) edges.push([pIdx, i]);
      } catch {
        const rootIdx = simNodes.findIndex((m) => m.depth === 0);
        if (rootIdx >= 0 && rootIdx !== i) edges.push([rootIdx, i]);
      }
    }

    const styles = getComputedStyle(document.documentElement);
    const bgColor = styles.getPropertyValue("--bg").trim() || "#090d16";
    const gridColor = styles.getPropertyValue("--grid").trim() || "rgba(255, 255, 255, 0.03)";
    const lineColor = styles.getPropertyValue("--line").trim() || "#1e293b";
    const textMute = styles.getPropertyValue("--mute").trim() || "#64748b";
    const textLight = styles.getPropertyValue("--text").trim() || "#f8fafc";
    const goodColor = styles.getPropertyValue("--good").trim() || "#10b981";
    const badColor = styles.getPropertyValue("--bad").trim() || "#f43f5e";
    const accentColor = styles.getPropertyValue("--accent").trim() || "#6366f1";
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    let frame = 0;
    const maxFrames = 180;
    let pulseAngle = 0;

    function simulate() {
      frame++;
      const cooling = Math.max(0.015, 1 - frame / maxFrames);
      const nodes = nodesRef.current;

      // Node Repulsion
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          let dx = nodes[j].x - nodes[i].x;
          let dy = nodes[j].y - nodes[i].y;
          const d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
          const force = ((nodes[i].radius + nodes[j].radius + 50) ** 2 / (d * d)) * 1.5 * cooling;
          dx = (dx / d) * force;
          dy = (dy / d) * force;
          nodes[i].vx -= dx;
          nodes[i].vy -= dy;
          nodes[j].vx += dx;
          nodes[j].vy += dy;
        }
      }

      // Edge springs
      for (const [a, b] of edges) {
        let dx = nodes[b].x - nodes[a].x;
        let dy = nodes[b].y - nodes[a].y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const targetLen = nodes[b].depth === 1 ? 90 : 130;
        const force = (d - targetLen) * 0.03 * cooling;
        dx = (dx / d) * force;
        dy = (dy / d) * force;
        nodes[a].vx += dx;
        nodes[a].vy += dy;
        nodes[b].vx -= dx;
        nodes[b].vy -= dy;
      }

      // Gravity towards center
      for (const n of nodes) {
        n.vx += (w / 2 - n.x) * 0.002 * cooling;
        n.vy += (h / 2 - n.y) * 0.002 * cooling;
        n.vx *= 0.82;
        n.vy *= 0.82;
        n.x = Math.max(30, Math.min(w - 30, n.x + n.vx));
        n.y = Math.max(30, Math.min(h - 30, n.y + n.vy));
      }
    }

    function draw() {
      pulseAngle += 0.03;
      const nodes = nodesRef.current;
      ctx.clearRect(0, 0, w, h);

      // Background subtle cybernetic grid
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      const gridSize = 24;
      for (let x = 0; x < w; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Draw Edges
      for (const [a, b] of edges) {
        const isSkipped = nodes[b].status === "skipped";
        ctx.beginPath();
        ctx.moveTo(nodes[a].x, nodes[a].y);
        ctx.lineTo(nodes[b].x, nodes[b].y);

        if (isSkipped) {
          ctx.strokeStyle = badColor;
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.globalAlpha = 0.35;
        } else {
          ctx.strokeStyle = lineColor;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([]);
          ctx.globalAlpha = 0.55;
        }
        ctx.stroke();

        // Edge energy particle
        if (!isSkipped && frame >= maxFrames) {
          const t = (Math.sin(pulseAngle + a + b) + 1) / 2;
          const px = nodes[a].x + (nodes[b].x - nodes[a].x) * t;
          const py = nodes[a].y + (nodes[b].y - nodes[a].y) * t;
          ctx.fillStyle = accentColor;
          ctx.globalAlpha = 0.45;
          ctx.beginPath();
          ctx.arc(px, py, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      // Draw Nodes
      for (const n of nodes) {
        const isRoot = n.depth === 0;
        const isSkipped = n.status === "skipped";
        const isSelected = selectedNodeRef.current?.url === n.url;

        let nodeColor = isRoot ? accentColor : isSkipped ? badColor : goodColor;

        // Ambient pulsating aura for root node
        if (isRoot) {
          const auraR = n.radius + 8 + Math.sin(pulseAngle * 1.5) * 3;
          ctx.beginPath();
          ctx.arc(n.x, n.y, auraR, 0, Math.PI * 2);
          ctx.fillStyle = accentColor;
          ctx.globalAlpha = 0.18;
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // Selection highlight ring
        if (isSelected) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.radius + 6, 0, Math.PI * 2);
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Node circle
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fillStyle = nodeColor;
        ctx.fill();
        ctx.strokeStyle = bgColor;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Node label
        if (isRoot || n.depth === 1 || isSelected || nodes.length <= 12) {
          const path = (() => {
            try {
              const u = new URL(n.url);
              return u.pathname === "/" ? "root /" : u.pathname;
            } catch {
              return n.url;
            }
          })();
          const truncated = path.length > 20 ? path.slice(0, 18) + "…" : path;

          ctx.fillStyle = isSelected ? textLight : isSkipped ? badColor : textMute;
          ctx.font = isSelected ? "600 11px system-ui, sans-serif" : "500 10px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(truncated, n.x, n.y + n.radius + 14);
        }
      }
    }

    redrawRef.current = draw;

    function loop() {
      if (frame < maxFrames) {
        simulate();
        draw();
        animFrameRef.current = requestAnimationFrame(loop);
      } else {
        draw();
        // Stop continuous animation once the force layout has converged so idle CPU stays at 0%.
        animFrameRef.current = 0;
      }
    }
    if (reducedMotion) {
      while (frame < maxFrames) simulate();
      draw();
    } else {
      loop();
    }

    // Mouse Interaction
    const handleCanvasClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const nodes = nodesRef.current;
      for (const n of nodes) {
        const dist = Math.sqrt((n.x - mx) ** 2 + (n.y - my) ** 2);
        if (dist <= n.radius + 6) {
          setSelectedNode(n);
          return;
        }
      }
      setSelectedNode(null);
    };

    canvas.addEventListener("click", handleCanvasClick);

    return () => {
      redrawRef.current = null;
      cancelAnimationFrame(animFrameRef.current);
      canvas.removeEventListener("click", handleCanvasClick);
    };
  }, [viewMode, allNodes.length]);

  // Hierarchical tree grouped by path
  const filteredTreeNodes = allNodes.filter((n) =>
    (n.url + " " + (n.title || "") + " " + (n.reason || "")).toLowerCase().includes(searchFilter.toLowerCase())
  );

  return (
    <div className="crawl-visualizer-container" ref={containerRef}>
      {/* Control bar */}
      <div className="crawl-header-bar">
        <div className="crawl-mode-toggles">
          <button
            type="button"
            className={`btn small ${viewMode === "graph" ? "" : "ghost"}`}
            onClick={() => setViewMode("graph")}
          >
            <NetworkIcon size={14} /> Network Topology
          </button>
          <button
            type="button"
            className={`btn small ${viewMode === "tree" ? "" : "ghost"}`}
            onClick={() => setViewMode("tree")}
          >
            <LayersIcon size={14} /> Architecture Tree
          </button>
        </div>

        <div className="crawl-legend-clean">
          <span className="legend-chip">
            <span className="chip-dot" style={{ background: "var(--accent)" }} /> Root Origin
          </span>
          <span className="legend-chip">
            <span className="chip-dot" style={{ background: "var(--good)" }} /> Crawled & Analyzed
          </span>
          <span className="legend-chip">
            <span className="chip-dot" style={{ background: "var(--bad)" }} /> Skipped Target
          </span>
          <span className="legend-count">{allNodes.length} Total Nodes</span>
        </div>
      </div>

      {/* Main Visualizer Area */}
      {viewMode === "graph" ? (
        <div className="crawl-graph-wrapper">
          <canvas ref={canvasRef} className="crawl-canvas" />
          <div className="crawl-graph-hint">
            <span>Click any node in the topology network to inspect metadata</span>
          </div>
        </div>
      ) : (
        <div className="crawl-tree-view">
          <div className="crawl-tree-search">
            <SearchIcon size={14} className="search-icon-inline" />
            <input
              type="text"
              placeholder="Filter site hierarchy by path or title..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="crawl-tree-input"
            />
          </div>

          <div className="crawl-nodes-list">
            {filteredTreeNodes.map((n) => {
              const u = (() => {
                try {
                  return new URL(n.url).pathname;
                } catch {
                  return n.url;
                }
              })();
              const isSelected = selectedNodeRef.current?.url === n.url;

              return (
                <div
                  key={n.url}
                  className={`crawl-tree-row ${isSelected ? "selected" : ""} depth-${n.depth}`}
                  style={{ paddingLeft: `${n.depth * 24 + 16}px` }}
                  onClick={() => setSelectedNode(n)}
                >
                  <div className="row-indicator">
                    {n.depth === 0 ? (
                      <span className="node-type-badge root">ROOT</span>
                    ) : (
                      <span className="tree-branch-line">└─</span>
                    )}
                    <span
                      className={`status-indicator-dot ${n.status === "ok" ? "ok" : "skipped"}`}
                    />
                  </div>

                  <div className="row-content">
                    <strong className="row-path">{u}</strong>
                    {n.title && <span className="row-title">{n.title}</span>}
                    {n.status === "skipped" && (
                      <span className="row-skipped-badge">
                        <AlertTriangleIcon size={12} /> {n.reason}
                      </span>
                    )}
                  </div>

                  <div className="row-meta">
                    {n.status === "ok" && (
                      <>
                        <span className="meta-pill">{n.actions ?? 0} actions</span>
                        <span className="meta-pill">{n.forms ?? 0} forms</span>
                      </>
                    )}
                    <span className="meta-depth">Depth {n.depth}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected Node Inspector Drawer */}
      {selectedNode && (
        <div className="crawl-node-inspector">
          <div className="inspector-header">
            <div className="inspector-title">
              <FileTextIcon size={16} />
              <h4>Node Inspection</h4>
            </div>
            <button
              className="inspector-close"
              onClick={() => setSelectedNode(null)}
              aria-label="Close inspector"
            >
              <XIcon size={14} />
            </button>
          </div>
          <div className="inspector-body">
            <div className="inspector-item">
              <label>URL</label>
              <code>{selectedNode.url}</code>
            </div>
            {selectedNode.title && (
              <div className="inspector-item">
                <label>Page Title</label>
                <span>{selectedNode.title}</span>
              </div>
            )}
            <div className="inspector-row-grid">
              <div className="inspector-item">
                <label>Status</label>
                <span className={selectedNode.status === "ok" ? "tag-pass" : "tag-fail"}>
                  {selectedNode.status === "ok" ? "Crawled & Analyzed" : "Skipped"}
                </span>
              </div>
              <div className="inspector-item">
                <label>Crawl Depth</label>
                <span>Depth {selectedNode.depth}</span>
              </div>
              {selectedNode.status === "ok" && (
                <>
                  <div className="inspector-item">
                    <label>Interactive Controls</label>
                    <span>{selectedNode.actions ?? 0} actions detected</span>
                  </div>
                  <div className="inspector-item">
                    <label>Forms</label>
                    <span>{selectedNode.forms ?? 0} forms detected</span>
                  </div>
                </>
              )}
            </div>
            {selectedNode.status === "skipped" && selectedNode.reason && (
              <div className="inspector-item warning-item">
                <label>Skip Reason</label>
                <span>{selectedNode.reason}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
