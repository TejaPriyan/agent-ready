import { crawl, type CrawlResult } from "@/lib/crawler";
import { buildReport } from "@/lib/scoring";
import { UrlBlockedError } from "@/lib/security";

export const runtime = "nodejs";
export const maxDuration = 60;
const hits = new Map<string, number[]>(); // in-memory; use a shared store behind multiple instances
let active = 0;
const MAX_ACTIVE = 4;

function clientIp(req: Request): string {
  const raw =
    req.headers.get("x-vercel-forwarded-for") ??
    req.headers.get("x-real-ip") ??
    req.headers.get("x-forwarded-for");
  return raw?.split(",")[0]?.trim() || "anon";
}

function explain(r: CrawlResult): string {
  const why = r.skipped.map((s) => s.reason).join(" ");
  if (/robots/.test(why)) return "Crawling is restricted by the site's robots policy.";
  if (/TIMEOUT/.test(why)) return "The website did not respond within the allowed time.";
  if (/HTTP (401|403|429)/.test(why)) return "The website declined the request.";
  if (/HTTP \d+|not HTML/.test(why)) return "The page did not return HTML content. No analysis was produced.";
  return "The website could not be reached from the AGENT READY server. No analysis was produced.";
}

export async function POST(req: Request) {
  const ip = clientIp(req);
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (hits.size > 1000) {
    for (const [k, v] of hits) if (v.every((t) => now - t >= 60_000)) hits.delete(k);
  }
  if (recent.length >= 5) return Response.json({ error: "Too many analyses. Try again in a minute." }, { status: 429 });
  if (active >= MAX_ACTIVE) return Response.json({ error: "The analyzer is busy. Try again shortly." }, { status: 503 });
  hits.set(ip, [...recent, now]);

  const { url } = await req.json().catch(() => ({}));
  if (typeof url !== "string" || url.length > 2048) {
    return Response.json({ error: "Enter a valid public HTTP or HTTPS URL." }, { status: 400 });
  }

  const signal = AbortSignal.any([req.signal, AbortSignal.timeout(45_000)]);
  const enc = new TextEncoder();
  active++;
  const stream = new ReadableStream({
    async start(ctl) {
      const send = (o: unknown) => {
        try {
          ctl.enqueue(enc.encode(JSON.stringify(o) + "\n"));
        } catch {
          /* client disconnected */
        }
      };
      try {
        const res = await crawl(url, send, undefined, signal);
        if (!res.pages.length) send({ type: "error", message: explain(res) });
        else {
          const report = buildReport(res, send);
          send({ type: "stage", stage: "BUILDING REPORT" });
          send({ type: "result", report });
        }
      } catch (e) {
        send({
          type: "error",
          message: e instanceof UrlBlockedError ? e.message : "The website could not be analyzed.",
        });
      } finally {
        active--;
        try {
          ctl.close();
        } catch {
          /* already closed */
        }
      }
    },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson", "cache-control": "no-store" } });
}
