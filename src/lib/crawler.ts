import { LIMITS, assertPublicUrl, safeFetch, type Fetched } from "./security";
import { analyzePage, sameSite, type PageReport } from "./analyze";

export interface CrawlResult {
  origin: string;
  robots: boolean;
  sitemap: boolean;
  llmsTxt: boolean;
  agentsTxt: boolean;
  mcpJson: boolean;
  llmsTxtContent: string;
  agentsTxtContent: string;
  mcpJsonContent: string;
  pages: PageReport[];
  skipped: { url: string; reason: string }[];
  partial: boolean;
}

export type Emit = (e: { type: "stage"; stage: string; url?: string }) => void;

// Injectable so the crawler can be tested without network access. Production always uses the SSRF-guarded defaults.
export interface Deps {
  fetcher: (url: string, accept?: string, signal?: AbortSignal) => Promise<Fetched>;
  validate: (url: string) => Promise<URL>;
}

// Minimal robots.txt support: Disallow prefixes in groups that include "User-agent: *". No wildcard/Allow handling.
export function disallowed(txt: string): string[] {
  const out: string[] = [];
  let applies = false;
  let inAgents = false;
  for (const line of txt.split(/\r?\n/)) {
    const [k, ...v] = line.split("#")[0].split(":");
    const key = k.trim().toLowerCase();
    const val = v.join(":").trim();
    if (key === "user-agent") {
      applies = inAgents ? applies || val === "*" : val === "*";
      inAgents = true;
    } else {
      inAgents = false;
      if (applies && key === "disallow" && val) out.push(val);
    }
  }
  return out;
}

const norm = (u: string) => u.split("#")[0];

export async function crawl(
  input: string,
  emit: Emit = () => {},
  deps: Deps = { fetcher: safeFetch, validate: assertPublicUrl },
  signal?: AbortSignal
): Promise<CrawlResult> {
  emit({ type: "stage", stage: "VALIDATING URL" });
  const start = await deps.validate(input);
  emit({ type: "stage", stage: "CHECKING CRAWL POLICY" });
  const get = (p: string, accept: string) => deps.fetcher(new URL(p, start).href, accept, signal).catch(() => null);

  // Fetch standard files + new agent protocol files in parallel
  const [rb, sm, llms, agents, mcp] = await Promise.all([
    get("/robots.txt", "text/plain"),
    get("/sitemap.xml", "application/xml,text/xml"),
    get("/llms.txt", "text/plain"),
    get("/agents.txt", "text/plain"),
    get("/.well-known/mcp.json", "application/json"),
  ]);

  emit({ type: "stage", stage: "CHECKING AGENT PROTOCOLS" });

  const robots = rb?.status === 200 && !/html/i.test(rb.contentType);
  const sitemap = sm?.status === 200 && /<(urlset|sitemapindex)/i.test(sm.body);

  // llms.txt: must be text, non-empty, and not an HTML error page
  const llmsTxt = llms?.status === 200 && !/html/i.test(llms.contentType) && llms.body.trim().length > 10;
  const llmsTxtContent = llmsTxt ? llms!.body.slice(0, 2000) : "";

  // agents.txt: must be text, non-empty
  const agentsTxt = agents?.status === 200 && !/html/i.test(agents.contentType) && agents.body.trim().length > 10;
  const agentsTxtContent = agentsTxt ? agents!.body.slice(0, 2000) : "";

  // MCP: must be valid JSON with at least a name or tools field
  let mcpJson = false;
  let mcpJsonContent = "";
  if (mcp?.status === 200 && /json/i.test(mcp.contentType)) {
    try {
      const parsed = JSON.parse(mcp.body);
      mcpJson = !!(parsed.name || parsed.tools || parsed.schema_version || parsed.resources);
      mcpJsonContent = mcp.body.slice(0, 2000);
    } catch {
      /* invalid JSON */
    }
  }

  const rules = robots ? disallowed(rb!.body) : [];

  const pages: PageReport[] = [];
  const skipped: CrawlResult["skipped"] = [];
  const seen = new Set([norm(start.href)]);
  let frontier = [{ url: norm(start.href), depth: 0 }];
  let host = start.hostname;
  let partial = false;
  emit({ type: "stage", stage: "DISCOVERING PAGES" });

  while (frontier.length && pages.length < LIMITS.MAX_PAGES) {
    if (signal?.aborted) {
      partial = true;
      break;
    }
    const next: typeof frontier = [];
    for (let i = 0; i < frontier.length; i += LIMITS.CONCURRENCY) {
      if (signal?.aborted) {
        partial = true;
        break;
      }
      const room = LIMITS.MAX_PAGES - pages.length;
      if (room <= 0) {
        partial = true;
        break;
      }
      await Promise.all(
        frontier.slice(i, i + Math.min(LIMITS.CONCURRENCY, room)).map(async ({ url, depth }) => {
          if (signal?.aborted) return;
          const u = new URL(url);
          if (rules.some((r) => (u.pathname + u.search).startsWith(r))) {
            return void skipped.push({ url, reason: "blocked by robots.txt" });
          }
          try {
            emit({ type: "stage", stage: "PARSING STRUCTURE", url });
            const r = await deps.fetcher(url, undefined, signal);
            const finalHost = new URL(r.url).hostname;
            if (depth === 0) host = finalHost; // apex -> www redirects define the site host
            else if (!sameSite(finalHost, host)) {
              return void skipped.push({ url, reason: `redirected off-site (${finalHost})` });
            }
            if (r.status >= 400) return void skipped.push({ url, reason: `HTTP ${r.status}` });
            if (!/html/i.test(r.contentType)) return void skipped.push({ url, reason: "not HTML" });
            seen.add(norm(r.url));
            const page = analyzePage(r.body, r.url, depth, { status: r.status, ms: r.ms, bytes: r.bytes });
            pages.push(page);
            if (depth < LIMITS.MAX_DEPTH) {
              for (const l of page.internalLinks) {
                const n = norm(l);
                if (!seen.has(n) && sameSite(new URL(n).hostname, host)) {
                  seen.add(n);
                  next.push({ url: n, depth: depth + 1 });
                }
              }
            }
          } catch (e) {
            skipped.push({ url, reason: e instanceof Error ? e.message : "failed" });
          }
        })
      );
    }
    if (pages.length >= LIMITS.MAX_PAGES && next.length > 0) partial = true;
    frontier = next;
  }

  return {
    origin: pages[0] ? new URL(pages[0].url).origin : start.origin,
    robots,
    sitemap,
    llmsTxt: !!llmsTxt,
    agentsTxt: !!agentsTxt,
    mcpJson,
    llmsTxtContent,
    agentsTxtContent,
    mcpJsonContent,
    pages,
    skipped,
    partial,
  };
}
