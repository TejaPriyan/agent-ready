# AGENT READY

**Live App:** [tejapriyan-agent-ready.vercel.app](https://tejapriyan-agent-ready.vercel.app/)

[![CI](https://github.com/TejaPriyan/agent-ready/actions/workflows/ci.yml/badge.svg)](https://github.com/TejaPriyan/agent-ready/actions/workflows/ci.yml)

A deterministic website auditor for AI agent readiness across 8 categories — Discoverability, Structure, Semantic Clarity, Actions, Forms, Machine Data, Accessibility, and Agent Protocols (`llms.txt`, `agents.txt`, `/.well-known/mcp.json`). Zero LLM guesswork or API keys required.

## Highlights

- **SSRF-Hardened Crawler (`src/lib/security.ts`, `src/lib/crawler.ts`)**: Re-validates DNS at connect time to prevent DNS rebinding, blocks private/loopback/link-local/CGNAT IPs and non-standard ports, enforces a 2 MB response cap, cancels in-flight sockets on disconnect/timeout, and respects `robots.txt`.
- **Deterministic Weighted Scoring (`src/lib/scoring.ts`)**: Reproducible evidence-backed scoring across 8 categories, excluding non-applicable checks rather than scoring them as zero.
- **Interactive Visualizations & Generators**: Precision radial gauge, 8-axis vector radar chart, interactive Crawl Topology Map, Agent View Simulator, Remediation Code Snippets, and one-click `llms.txt` / `agents.txt` / `mcp.json` Protocol Generator.
- **Export & Share**: Download JSON, formula-injection-safe CSV, printable PDF, or live Markdown/HTML score badges.

## Getting Started

```bash
npm install
npm run typecheck && npm test
npm run dev            # http://localhost:3000
npm run build && npm start
```

For Docker standalone builds:

```bash
DOCKER_BUILD=1 docker build -t agent-ready . && docker run -p 3000:3000 agent-ready
```

## License

MIT © 2026 Teja Priyan
