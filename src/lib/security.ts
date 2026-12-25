import http from "node:http";
import https from "node:https";
import { lookup as dnsLookup } from "node:dns";
import { lookup } from "node:dns/promises";
import ipaddr from "ipaddr.js";

// Server-side limits. Never read from the client.
export const LIMITS = {
  MAX_PAGES: 25,
  MAX_DEPTH: 2,
  TIMEOUT_MS: 10_000,
  MAX_BYTES: 2 * 1024 * 1024,
  CONCURRENCY: 3,
  MAX_REDIRECTS: 5,
} as const;

export class UrlBlockedError extends Error {}
const INVALID = "Enter a valid public HTTP or HTTPS URL.";

// Only globally routable unicast addresses pass. Rejects private, loopback,
// link-local, CGNAT, multicast, reserved, ULA, and IPv4-mapped IPv6 of those.
export function isPublicIp(ip: string): boolean {
  try {
    return ipaddr.process(ip).range() === "unicast";
  } catch {
    return false;
  }
}

export async function assertPublicUrl(raw: string): Promise<URL> {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new UrlBlockedError(INVALID);
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new UrlBlockedError(INVALID);
  if (u.username || u.password) throw new UrlBlockedError(INVALID);
  if (u.port && u.port !== "80" && u.port !== "443") throw new UrlBlockedError(INVALID);
  const host = u.hostname.replace(/^\[|\]$/g, "").toLowerCase().replace(/\.$/, "");
  const isIp = ipaddr.isValid(host);
  if (!isIp && (!host.includes(".") || /(^|\.)(localhost|local|internal|lan|home|corp)$/.test(host))) {
    throw new UrlBlockedError(INVALID);
  }
  const addrs = isIp ? [{ address: host }] : await lookup(host, { all: true }).catch(() => []);
  if (!addrs.length || !addrs.every((a) => isPublicIp(a.address))) throw new UrlBlockedError(INVALID);
  return u;
}

// Re-validates at connect time so a DNS answer cannot change between check and use (rebinding).
function guardedLookup(hostname: string, opts: any, cb: any) {
  dnsLookup(hostname, { all: true }, (err, addrs) => {
    if (err) return cb(err);
    if (!addrs.length || !addrs.every((a) => isPublicIp(a.address))) return cb(new UrlBlockedError(INVALID));
    opts?.all ? cb(null, addrs) : cb(null, addrs[0].address, addrs[0].family);
  });
}

export interface Fetched {
  url: string;
  status: number;
  contentType: string;
  body: string;
  ms: number;
  bytes: number;
}

function once(url: URL, accept: string, signal?: AbortSignal) {
  return new Promise<{ status: number; headers: http.IncomingHttpHeaders; body: string; bytes: number }>(
    (resolve, reject) => {
      if (signal?.aborted) return reject(new Error("ABORTED"));
      let settled = false;
      const cleanup = () => {
        clearTimeout(timer);
        signal?.removeEventListener("abort", onAbort);
      };
      const doneResolve = (val: { status: number; headers: http.IncomingHttpHeaders; body: string; bytes: number }) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(val);
      };
      const fail = (e: Error) => {
        if (settled) return;
        settled = true;
        cleanup();
        req.destroy();
        reject(e);
      };
      const onAbort = () => fail(new Error("ABORTED"));

      const req = (url.protocol === "https:" ? https : http).request(
        url,
        {
          method: "GET",
          lookup: guardedLookup as any,
          headers: {
            "user-agent": "AgentReadyBot/0.1 (signal audit)",
            accept,
            "accept-encoding": "identity",
          },
        },
        (res) => {
          const status = res.statusCode ?? 0;
          if (status >= 300 && status < 400) {
            res.resume();
            return doneResolve({ status, headers: res.headers, body: "", bytes: 0 });
          }
          const declaredLen = Number(res.headers["content-length"] ?? 0);
          if (Number.isFinite(declaredLen) && declaredLen > LIMITS.MAX_BYTES) {
            res.resume();
            return fail(new Error("Response too large."));
          }
          const chunks: Buffer[] = [];
          let bytes = 0;
          res.on("data", (c: Buffer) => {
            bytes += c.length;
            if (bytes > LIMITS.MAX_BYTES) return fail(new Error("Response too large."));
            chunks.push(c);
          });
          res.on("end", () => {
            doneResolve({
              status,
              headers: res.headers,
              body: Buffer.concat(chunks).toString("utf8"),
              bytes,
            });
          });
          res.on("error", (e) => fail(e));
        }
      );

      const timer = setTimeout(() => fail(new Error("TIMEOUT")), LIMITS.TIMEOUT_MS);
      signal?.addEventListener("abort", onAbort, { once: true });
      req.on("error", (e) => fail(e));
      req.end();
    }
  );
}

// Follows redirects manually, re-validating every hop.
export async function safeFetch(
  raw: string,
  accept = "text/html,application/xhtml+xml",
  signal?: AbortSignal
): Promise<Fetched> {
  let url = await assertPublicUrl(raw);
  const t0 = Date.now();
  for (let i = 0; i <= LIMITS.MAX_REDIRECTS; i++) {
    if (signal?.aborted) throw new Error("ABORTED");
    const r = await once(url, accept, signal);
    const rawLoc = r.headers.location;
    const loc = Array.isArray(rawLoc) ? rawLoc[0] : rawLoc;
    if (r.status >= 300 && r.status < 400 && loc) {
      let nextHref: string;
      try {
        nextHref = new URL(loc, url).href;
      } catch {
        throw new UrlBlockedError(INVALID);
      }
      url = await assertPublicUrl(nextHref);
      continue;
    }
    return {
      url: url.href,
      status: r.status,
      contentType: String(r.headers["content-type"] ?? ""),
      body: r.body,
      ms: Date.now() - t0,
      bytes: r.bytes,
    };
  }
  throw new Error("Too many redirects.");
}
