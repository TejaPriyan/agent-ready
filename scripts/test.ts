import { assertPublicUrl, isPublicIp } from "../src/lib/security";
import { crawl, disallowed } from "../src/lib/crawler";
import { buildReport } from "../src/lib/scoring";
let fails = 0; const ok = (c: boolean, m: string) => { if (!c) { fails++; console.log("FAIL", m); } };

async function main() {
  for (const u of ["http://localhost", "http://127.0.0.1", "http://0.0.0.0", "http://[::1]", "http://10.0.0.1", "http://192.168.1.1", "http://172.16.0.1", "http://169.254.169.254/latest", "http://2130706433", "http://0x7f.1", "http://[::ffff:127.0.0.1]", "http://[::ffff:7f00:1]", "http://100.64.0.1", "http://[fd00::1]", "http://[fe80::1]", "file:///etc/passwd", "ftp://example.com", "javascript:alert(1)", "http://u:p@8.8.8.8", "http://93.184.216.34:8080/", "http://intranet", "http://foo.internal", "http://localhost.", "not a url", ""])
    ok(await assertPublicUrl(u).then(() => false, () => true), "should block " + u);
  for (const u of ["http://93.184.216.34/", "https://[2606:4700:4700::1111]/"]) ok(await assertPublicUrl(u).then(() => true, () => false), "should allow " + u);
  ok(!isPublicIp("not-an-ip"), "garbage ip rejected");
  ok(JSON.stringify(disallowed("User-agent: Bot\nDisallow: /a\n\nUser-agent: *\nDisallow: /private\n")) === '["/private"]', "robots groups");

  const html = (b: string, head = "") => `<!doctype html><html lang="en"><head><title>T</title>${head}</head><body>${b}</body></html>`;
  const site: Record<string, { status?: number; ct?: string; body: string; url?: string }> = {
    "/robots.txt": { ct: "text/plain", body: "User-agent: *\nDisallow: /private" },
    "/": { body: html(`<header></header><nav><a href="/products">Products</a><a href="/about">About</a></nav><main><h1>Shop</h1><h3>Skip</h3>
      <a href="/products/a">Learn More</a><a href="/products/b">Learn More</a><a href="/private/x">Secret</a><a href="/missing">Gone</a><a href="https://other.example/">Out</a><a href="#">Nothing</a><a href="/doc.pdf">Docs</a>
      <div onclick="buy()">Buy now</div><button>Add to cart</button><img src="a.png"><img src="b.png" alt="">
      <form action="/c" method="post"><input type="email" name="e"><label for="n">Name</label><input id="n" name="n"><button>Send</button></form></main><footer></footer>`,
      `<link rel="canonical" href="/"><script type="application/ld+json">{"@graph":[{"@type":"Product"},{"@type":["Organization"]}]}</script>`) },
    "/products": { body: html(`<main><h1>P</h1><a href="/">Home</a></main>`) },
    "/about": { url: "https://evil.example/", body: html("<h1>x</h1>") },
    "/products/a": { body: html(`<main><h1>A</h1></main>`) }, "/products/b": { body: html(`<main><h1>B</h1></main>`) },
    "/missing": { status: 404, body: "nope" },
  };
  const deps = {
    validate: async (u: string) => new URL(u),
    fetcher: async (u: string) => { const p = new URL(u).pathname; const s = site[p]; if (!s) return { url: u, status: 404, contentType: "text/html", body: "", ms: 1, bytes: 0 };
      return { url: s.url ?? u, status: s.status ?? 200, contentType: s.ct ?? "text/html", body: s.body, ms: 5, bytes: s.body.length }; },
  };
  const stages: string[] = [];
  const res = await crawl("https://shop.example/", (e) => stages.push(e.stage), deps);
  const rep = buildReport(res); const rep2 = buildReport(res);
  ok(JSON.stringify(rep) === JSON.stringify(rep2), "scoring deterministic");
  ok(res.robots && !res.sitemap, "robots found, sitemap missing");
  const reasons = res.skipped.map((s) => s.url.replace("https://shop.example", "") + ":" + s.reason).join("|");
  ok(/private\/x:blocked by robots/.test(reasons), "robots respected: " + reasons);
  ok(/missing:HTTP 404/.test(reasons), "404 skipped");
  ok(/about:redirected off-site/.test(reasons), "off-site redirect skipped");
  ok(res.pages.length === 4, "4 pages analyzed, got " + res.pages.length);
  const home = res.pages[0];
  ok(home.schemaTypes.includes("Product") && home.schemaTypes.includes("Organization"), "json-ld @graph + array types");
  ok(home.actions.some((a) => !a.native && a.label === "Buy now"), "div onclick flagged non-native");
  ok(home.actions.filter((a) => a.label === "Learn More").length === 2, "learn more actions");
  ok(home.actions.some((a) => a.type === "download"), "pdf = download");
  ok(home.actions.some((a) => a.type === "external"), "external link");
  ok(home.forms[0].unlabeled.length === 1 && home.forms[0].missingAutocomplete === 1 && home.forms[0].hasSubmit, "form analysis");
  ok(home.imagesNoAltCount === 1 && home.images === 2, "alt: empty alt counts as present");
  ok(home.headingSkips === 1, "heading skip");
  ok(home.needsRendering === false, "JSON-LD script alone must not imply JS rendering");
  const f = (id: string) => rep.checks.find((c) => c.id === id)!;
  ok(f("dup").status !== "pass" && f("generic").status !== "pass" && f("flabel").status !== "pass" && f("native").ratio! < 1, "findings raised");
  ok(f("sitemap").ratio === 0, "sitemap fail");
  ok(rep.findings.filter((x) => x.label === "sitemap.xml detected").length === 1, "findings deduped across categories");
  ok(rep.overall !== null && rep.overall > 0 && rep.overall < 100, "overall in range: " + rep.overall);
  ok(rep.findings.every((x) => x.fix && x.evidence.length > 0), "every finding has fix + evidence");
  ok(stages.includes("DISCOVERING PAGES"), "real stages emitted");
  if (process.env.DUMP) (await import("node:fs")).writeFileSync(process.env.DUMP, JSON.stringify(rep));
  console.log(JSON.stringify({ overall: rep.overall, cats: rep.categories.map((c) => c.category + ":" + c.score), findings: rep.findings.map((x) => x.id + ":" + x.status) }));
  console.log(fails ? `${fails} FAILED` : "ALL PASSED");
  process.exit(fails ? 1 : 0);
}
main();
