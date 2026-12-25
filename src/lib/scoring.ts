import type { CrawlResult } from "./crawler";

// Deterministic rules. category score = 100 * sum(weight * ratio) / sum(weight) over applicable checks.
// A check with ratio === null is not applicable (e.g. no forms) and is excluded, never scored as zero.
export const CATEGORIES = ["DISCOVERABILITY", "STRUCTURE", "SEMANTIC CLARITY", "ACTIONS", "FORMS", "MACHINE DATA", "ACCESSIBILITY", "AGENT PROTOCOLS"] as const;
export type Category = (typeof CATEGORIES)[number];
export const PASS = 0.9, WARN = 0.5; // ratio >= PASS: pass, >= WARN: warning, else failure

export interface Ev { page: string; element?: string; text?: string; target?: string }
interface Result { ratio: number | null; evidence: Ev[] }
interface Check { id: string; category: Category; label: string; weight: number; fix: string; run: (c: Ctx) => Result }
interface Ctx { pages: CrawlResult["pages"]; robots: boolean; sitemap: boolean; llmsTxt: boolean; agentsTxt: boolean; mcpJson: boolean; actions: (CrawlResult["pages"][0]["actions"][0] & { page: string })[] }

const share = <T,>(items: T[], ok: (t: T) => boolean, ev: (t: T) => Ev): Result => {
  if (!items.length) return { ratio: null, evidence: [] };
  const bad = items.filter((i) => !ok(i));
  return { ratio: 1 - bad.length / items.length, evidence: bad.slice(0, 5).map(ev) };
};
const flag = (v: boolean, page: string, text: string): Result => ({ ratio: v ? 1 : 0, evidence: v ? [] : [{ page, text }] });
const pg = (ok: (p: Ctx["pages"][0]) => boolean) => (c: Ctx) => share(c.pages, ok, (p) => ({ page: p.url, text: p.title || "(no title)" }));
const AMBIGUOUS = /^(click here|here|learn more|read more|more|details|more info|link|go|continue|this)$/i;

export const CHECKS: Check[] = [
  { id: "robots", category: "DISCOVERABILITY", label: "robots.txt detected", weight: 5, fix: "Publish /robots.txt so crawl policy is explicit.", run: (c) => flag(c.robots, "/robots.txt", "not found") },
  { id: "sitemap", category: "DISCOVERABILITY", label: "sitemap.xml detected", weight: 15, fix: "Publish /sitemap.xml listing your important pages.", run: (c) => flag(c.sitemap, "/sitemap.xml", "not found") },
  { id: "titles", category: "DISCOVERABILITY", label: "Pages have titles", weight: 20, fix: "Give every page a unique, descriptive <title>.", run: pg((p) => p.title.length > 0) },
  { id: "canonical", category: "DISCOVERABILITY", label: "Canonical URLs declared", weight: 15, fix: 'Add <link rel="canonical"> to each page.', run: pg((p) => !!p.canonical) },
  { id: "nav", category: "DISCOVERABILITY", label: "Navigation landmark present", weight: 25, fix: "Wrap primary navigation in <nav>.", run: pg((p) => p.landmarks.nav > 0) },
  { id: "links", category: "DISCOVERABILITY", label: "Pages expose internal links", weight: 20, fix: "Link to related pages with real <a href> elements.", run: pg((p) => p.internalLinks.length >= 3) },

  { id: "main", category: "STRUCTURE", label: "Main landmark present", weight: 25, fix: "Wrap primary content in a single <main>.", run: pg((p) => p.landmarks.main > 0) },
  { id: "hf", category: "STRUCTURE", label: "Header and footer landmarks", weight: 15, fix: "Use <header> and <footer> for page chrome.", run: pg((p) => p.landmarks.header > 0 && p.landmarks.footer > 0) },
  { id: "h1", category: "STRUCTURE", label: "Exactly one h1", weight: 30, fix: "Use one <h1> that names the page.", run: pg((p) => p.h1Count === 1) },
  { id: "hier", category: "STRUCTURE", label: "Heading levels do not skip", weight: 30, fix: "Nest headings without skipping levels (h2 → h3, not h2 → h4).", run: pg((p) => p.headingSkips === 0) },

  { id: "native", category: "SEMANTIC CLARITY", label: "Controls use native elements", weight: 40, fix: "Replace clickable <div>/<span> with <button> or <a href>.", run: (c) => share(c.actions, (a) => a.native, (a) => ({ page: a.page, element: a.snippet, text: a.label })) },
  { id: "named", category: "SEMANTIC CLARITY", label: "Controls have accessible names", weight: 35, fix: "Give icon-only controls visible text or aria-label.", run: (c) => share(c.actions, (a) => a.label.length > 0, (a) => ({ page: a.page, element: a.snippet, target: a.target })) },
  { id: "ctx", category: "SEMANTIC CLARITY", label: "Pages declare a language", weight: 25, fix: 'Set <html lang="…">.', run: pg((p) => !!p.lang) },

  { id: "generic", category: "ACTIONS", label: "Labels are descriptive", weight: 40, fix: 'Replace labels like "Learn More" with specific ones, e.g. "View pricing plans".', run: (c) => share(c.actions.filter((a) => a.label), (a) => !AMBIGUOUS.test(a.label), (a) => ({ page: a.page, element: a.snippet, text: a.label, target: a.target })) },
  { id: "dup", category: "ACTIONS", label: "Same label never points to different destinations", weight: 35, fix: "Make labels unique per destination or add context via aria-label.",
    run: (c) => { const by = new Map<string, typeof c.actions>(); c.actions.filter((a) => a.label && a.target).forEach((a) => { const k = a.page + "|" + a.label.toLowerCase(); by.set(k, [...(by.get(k) ?? []), a]); });
      const bad = [...by.values()].filter((g) => new Set(g.map((a) => a.target)).size > 1);
      const n = [...by.values()].reduce((s, g) => s + g.length, 0);
      return n ? { ratio: 1 - bad.reduce((s, g) => s + g.length, 0) / n, evidence: bad.slice(0, 5).map((g) => ({ page: g[0].page, text: `"${g[0].label}" → ${new Set(g.map((a) => a.target)).size} destinations`, target: g[0].target })) } : { ratio: null, evidence: [] }; } },
  { id: "href", category: "ACTIONS", label: "Links expose a real destination", weight: 25, fix: 'Avoid href="#"; point links at real URLs.', run: (c) => share(c.actions.filter((a) => a.type !== "button" && a.type !== "submit"), (a) => !!a.target, (a) => ({ page: a.page, element: a.snippet, text: a.label })) },

  { id: "flabel", category: "FORMS", label: "Form fields are labeled", weight: 45, fix: "Associate every field with a <label for> or aria-label.",
    run: (c) => { const fs = c.pages.flatMap((p) => p.forms.map((f) => ({ ...f, page: p.url }))); const t = fs.reduce((s, f) => s + f.fields, 0); const bad = fs.flatMap((f) => f.unlabeled.map((e) => ({ page: f.page, element: e })));
      return fs.length && t ? { ratio: 1 - bad.length / t, evidence: bad.slice(0, 5) } : { ratio: null, evidence: [] }; } },
  { id: "fsubmit", category: "FORMS", label: "Forms have a submit control", weight: 25, fix: "Add a <button type=submit> with a clear label.", run: (c) => share(c.pages.flatMap((p) => p.forms.map((f) => ({ ...f, page: p.url }))), (f) => f.hasSubmit, (f) => ({ page: f.page, element: f.snippet })) },
  { id: "fauto", category: "FORMS", label: "Email/phone/password fields set autocomplete", weight: 20, fix: 'Add autocomplete="email", "tel", "current-password", etc.', run: (c) => share(c.pages.flatMap((p) => p.forms.map((f) => ({ ...f, page: p.url }))), (f) => f.missingAutocomplete === 0, (f) => ({ page: f.page, element: f.snippet, text: `${f.missingAutocomplete} field(s)` })) },
  { id: "fact", category: "FORMS", label: "Forms declare an action endpoint", weight: 10, fix: "Set an explicit action attribute.", run: (c) => share(c.pages.flatMap((p) => p.forms.map((f) => ({ ...f, page: p.url }))), (f) => !!f.action, (f) => ({ page: f.page, element: f.snippet })) },

  { id: "schema", category: "MACHINE DATA", label: "Structured data (JSON-LD / microdata)", weight: 35, fix: "Add JSON-LD (Organization, Product, Article, BreadcrumbList) where it applies.", run: pg((p) => p.schemaTypes.length > 0) },
  { id: "og", category: "MACHINE DATA", label: "OpenGraph metadata", weight: 15, fix: "Add og:title, og:description, og:image.", run: pg((p) => p.openGraph) },
  { id: "desc", category: "MACHINE DATA", label: "Meta description", weight: 20, fix: "Write a meta description for each page.", run: pg((p) => !!p.description) },
  { id: "canon2", category: "MACHINE DATA", label: "Canonical URLs declared", weight: 15, fix: 'Add <link rel="canonical">.', run: pg((p) => !!p.canonical) },
  { id: "sitemap2", category: "MACHINE DATA", label: "sitemap.xml detected", weight: 15, fix: "Publish /sitemap.xml.", run: (c) => flag(c.sitemap, "/sitemap.xml", "not found") },

  { id: "alt", category: "ACCESSIBILITY", label: "Images have alt attributes", weight: 40, fix: 'Add alt text (alt="" for decorative images).', run: (c) => { const n = c.pages.reduce((s, p) => s + p.images, 0); const m = c.pages.reduce((s, p) => s + p.imagesNoAltCount, 0); return n ? { ratio: 1 - m / n, evidence: c.pages.flatMap((p) => p.imagesNoAlt.map((e) => ({ page: p.url, element: e }))).slice(0, 5) } : { ratio: null, evidence: [] }; } },
  { id: "lang", category: "ACCESSIBILITY", label: "Pages declare a language", weight: 20, fix: 'Set <html lang="…">.', run: pg((p) => !!p.lang) },
  { id: "names", category: "ACCESSIBILITY", label: "Controls have accessible names", weight: 40, fix: "Add visible text or aria-label to unnamed controls.", run: (c) => share(c.actions, (a) => a.label.length > 0, (a) => ({ page: a.page, element: a.snippet })) },

  // ---- NEW: AGENT PROTOCOLS category ----
  { id: "llms", category: "AGENT PROTOCOLS", label: "llms.txt published", weight: 30, fix: "Publish /llms.txt describing your site for LLM agents. See llmstxt.org for the spec.", run: (c) => flag(c.llmsTxt, "/llms.txt", "not found — LLM agents cannot discover site-specific instructions") },
  { id: "agents", category: "AGENT PROTOCOLS", label: "agents.txt published", weight: 25, fix: "Publish /agents.txt declaring agent interaction policies, allowed actions, and rate limits.", run: (c) => flag(c.agentsTxt, "/agents.txt", "not found — agents have no machine-readable policy to follow") },
  { id: "mcp", category: "AGENT PROTOCOLS", label: "MCP manifest (.well-known/mcp.json)", weight: 35, fix: "Publish /.well-known/mcp.json to expose tools and resources via Model Context Protocol.", run: (c) => flag(c.mcpJson, "/.well-known/mcp.json", "not found — site is not discoverable by MCP-compatible agents") },
  { id: "robots2", category: "AGENT PROTOCOLS", label: "robots.txt detected", weight: 10, fix: "Publish /robots.txt so agents know what they can and cannot crawl.", run: (c) => flag(c.robots, "/robots.txt", "not found") },
];

export function buildReport(r: CrawlResult, emit?: (e: { type: "stage"; stage: string }) => void) {
  let last = "";
  const ctx: Ctx = {
    pages: r.pages, robots: r.robots, sitemap: r.sitemap,
    llmsTxt: r.llmsTxt, agentsTxt: r.agentsTxt, mcpJson: r.mcpJson,
    actions: r.pages.flatMap((p) => p.actions.map((a) => ({ ...a, page: p.url }))),
  };
  const checks = r.pages.length ? CHECKS.map((c) => { if (c.category !== last) { last = c.category; emit?.({ type: "stage", stage: "EVALUATING " + c.category }); } const x = c.run(ctx); const status = x.ratio === null ? "n/a" : x.ratio >= PASS ? "pass" : x.ratio >= WARN ? "warn" : "fail";
    return { id: c.id, category: c.category, label: c.label, weight: c.weight, ratio: x.ratio, status, evidence: x.evidence, fix: c.fix }; }) : [];
  const categories = CATEGORIES.map((category) => { const a = checks.filter((c) => c.category === category && c.ratio !== null); const w = a.reduce((s, c) => s + c.weight, 0);
    return { category, score: w ? Math.round((100 * a.reduce((s, c) => s + c.weight * c.ratio!, 0)) / w) : null }; });
  const group = (l: typeof checks) => [...new Map(l.map((c) => [c.label, { ...c, categories: l.filter((x) => x.label === c.label).map((x) => x.category) }] as const)).values()];
  const scored = categories.filter((c) => c.score !== null);
  const overall = scored.length ? Math.round(scored.reduce((s, c) => s + c.score!, 0) / scored.length) : null;

  // Build extended page details for Agent View
  const _pageDetails = r.pages.map((p) => ({
    lang: p.lang, canonical: p.canonical, h1Text: p.h1Text, landmarks: p.landmarks,
    actions: p.actions, forms: p.forms, schemaTypes: p.schemaTypes,
    needsRendering: p.needsRendering, h1Count: p.h1Count, headingSkips: p.headingSkips,
  }));

  return {
    site: r.origin, overall, categories, checks,
    findings: group(checks.filter((c) => c.status === "warn" || c.status === "fail")),
    positives: group(checks.filter((c) => c.status === "pass")),
    crawl: {
      pagesAnalyzed: r.pages.length, skipped: r.skipped, partial: r.partial,
      needsRendering: r.pages.filter((p) => p.needsRendering).map((p) => p.url),
      robots: r.robots, sitemap: r.sitemap, actions: ctx.actions.length,
      forms: r.pages.reduce((s, p) => s + p.forms.length, 0),
      llmsTxt: r.llmsTxt, agentsTxt: r.agentsTxt, mcpJson: r.mcpJson,
      llmsTxtContent: r.llmsTxtContent, agentsTxtContent: r.agentsTxtContent, mcpJsonContent: r.mcpJsonContent,
    },
    pages: r.pages.map((p) => ({ url: p.url, title: p.title, depth: p.depth, actions: p.actions.length, forms: p.forms.length, schemaTypes: p.schemaTypes })),
    _pageDetails,
    note: "Deterministic audit of observable agent-readiness signals. Not a test of any specific AI agent.",
  };
}
