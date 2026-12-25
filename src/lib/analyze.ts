import * as cheerio from "cheerio";

export interface Action {
  type: "button" | "link" | "submit" | "external" | "download";
  label: string;
  target?: string;
  native: boolean;
  handler: boolean;
  snippet: string;
}

export interface FormInfo {
  action: string;
  method: string;
  fields: number;
  unlabeled: string[];
  missingAutocomplete: number;
  hasSubmit: boolean;
  snippet: string;
}

export interface PageReport {
  url: string;
  depth: number;
  status: number;
  ms: number;
  bytes: number;
  title: string;
  h1Text: string;
  description: string;
  lang: string;
  canonical: string;
  openGraph: boolean;
  landmarks: { main: number; header: number; footer: number; nav: number };
  h1Count: number;
  headingSkips: number;
  images: number;
  imagesNoAlt: string[];
  imagesNoAltCount: number;
  needsRendering: boolean;
  actions: Action[];
  forms: FormInfo[];
  schemaTypes: string[];
  internalLinks: string[];
}

export const sameSite = (a: string, b: string) => a.replace(/^www\./, "") === b.replace(/^www\./, "");
const clip = (s: string, n = 160) => s.replace(/\s+/g, " ").trim().slice(0, n);

export function analyzePage(
  html: string,
  url: string,
  depth: number,
  meta: { status: number; ms: number; bytes: number }
): PageReport {
  const $ = cheerio.load(html);
  const base = new URL(url);
  const abs = (h?: string) => {
    try {
      return new URL(h ?? "", base).href.split("#")[0];
    } catch {
      return undefined;
    }
  };
  const label = (el: any) =>
    clip(
      $(el).attr("aria-label") ||
        $(el).text() ||
        $(el).attr("title") ||
        $(el).attr("value") ||
        $(el).find("img[alt]").attr("alt") ||
        "",
      80
    );

  const actions: Action[] = [];
  const internal = new Set<string>();
  $("a[href]").each((_, el) => {
    const raw = $(el).attr("href")!.trim();
    if (/^(#.+|mailto:|tel:)/i.test(raw)) return;
    const target = raw === "#" || /^javascript:/i.test(raw) ? undefined : abs(raw);
    const external = !!target && !sameSite(new URL(target).hostname, base.hostname);
    const download = !!$(el).attr("download") || /\.(pdf|zip|docx?|xlsx?|csv)(\?|$)/i.test(raw);
    actions.push({
      type: download ? "download" : external ? "external" : "link",
      label: label(el),
      target,
      native: true,
      handler: !!$(el).attr("onclick"),
      snippet: clip($.html(el)),
    });
    if (target && !external && !download && /^https?:/.test(target)) internal.add(target);
  });

  const isSubmit = (el: any) => {
    const t = ($(el).attr("type") ?? "").toLowerCase();
    return el.tagName === "input" ? t === "submit" : t === "submit" || (!t && $(el).closest("form").length > 0);
  };
  $("button, input[type=submit], input[type=button]").each((_, el) => {
    actions.push({
      type: isSubmit(el) ? "submit" : "button",
      label: label(el),
      native: true,
      handler: !!$(el).attr("onclick"),
      snippet: clip($.html(el)),
    });
  });
  $("div[onclick], span[onclick], [role=button]:not(button, a, input)").each((_, el) => {
    actions.push({ type: "button", label: label(el), native: false, handler: true, snippet: clip($.html(el)) });
  });

  const labelFor = new Set($("label[for]").map((_, l) => $(l).attr("for")).get());
  const forms: FormInfo[] = $("form")
    .map((_, f) => {
      const fields = $(f)
        .find("input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=image]), select, textarea")
        .toArray();
      const unlabeled = fields
        .filter((e) => {
          const id = $(e).attr("id");
          return !(
            $(e).attr("aria-label") ||
            $(e).attr("aria-labelledby") ||
            (id && labelFor.has(id)) ||
            $(e).closest("label").length
          );
        })
        .map((e) => clip($.html(e), 100));
      const missingAutocomplete = fields.filter(
        (e) => /^(email|tel|password)$/.test($(e).attr("type") ?? "") && !$(e).attr("autocomplete")
      ).length;
      const rawAction = $(f).attr("action");
      return {
        action: rawAction ? abs(rawAction) ?? "" : "",
        method: ($(f).attr("method") ?? "get").toLowerCase(),
        fields: fields.length,
        unlabeled,
        missingAutocomplete,
        hasSubmit: $(f).find("button:not([type=button]), input[type=submit], input[type=image]").length > 0,
        snippet: clip($.html(f), 120),
      };
    })
    .get();

  const levels = $("h1,h2,h3,h4,h5,h6")
    .map((_, h) => Number(h.tagName[1]))
    .get();
  const headingSkips = levels.filter((l, i) => i > 0 && l > levels[i - 1] + 1).length;

  const types = new Set<string>();
  const walk = (n: any) => {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) return n.forEach(walk);
    ([] as string[]).concat(n["@type"] ?? []).forEach((t: string) => types.add(String(t)));
    walk(n["@graph"]);
  };
  $('script[type="application/ld+json"]').each((_, s) => {
    try {
      walk(JSON.parse($(s).text()));
    } catch {
      types.add("(invalid JSON-LD)");
    }
  });
  $("[itemscope][itemtype]").each((_, e) => {
    const typeName = ($(e).attr("itemtype") ?? "").replace(/\/+$/, "").split("/").pop();
    if (typeName) types.add(typeName);
  });

  const title = clip($("title").first().text());
  const h1Text = clip($("h1").first().text(), 120);
  const description = clip($('meta[name="description"]').attr("content") ?? "");
  const lang = $("html").attr("lang") ?? "";
  const canonical = $('link[rel="canonical"]').attr("href") ?? "";
  const openGraph = $('meta[property^="og:"]').length > 0;
  const landmarks = {
    main: $("main, [role=main]").length,
    header: $("header, [role=banner]").length,
    footer: $("footer, [role=contentinfo]").length,
    nav: $("nav, [role=navigation]").length,
  };
  const h1Count = levels.filter((l) => l === 1).length;
  const images = $("img").length;
  const imagesNoAltCount = $("img:not([alt])").length;
  const imagesNoAlt = $("img:not([alt])")
    .map((_, i) => clip($.html(i), 100))
    .get()
    .slice(0, 5);
  const hasExecutableScript =
    $("script").filter((_, e) => !/json/i.test($(e).attr("type") ?? "")).length > 0;

  // Single-parse check: strip non-visible elements after extracting all DOM signals.
  $("script,style,noscript").remove();
  const visibleTextLen = $("body").text().replace(/\s+/g, " ").trim().length;
  const needsRendering = visibleTextLen < 200 && hasExecutableScript;

  return {
    url,
    depth,
    ...meta,
    title,
    h1Text,
    description,
    lang,
    canonical,
    openGraph,
    landmarks,
    h1Count,
    headingSkips,
    images,
    imagesNoAltCount,
    needsRendering,
    imagesNoAlt,
    actions,
    forms,
    schemaTypes: [...types],
    internalLinks: [...internal],
  };
}
