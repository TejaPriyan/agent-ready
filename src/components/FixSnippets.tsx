"use client";
import { useState } from "react";
import { WrenchIcon, CheckIcon, CopyIcon, XIcon, AlertTriangleIcon } from "./Icons";

/** Fix code snippet generator — for each finding, generates copy-paste HTML to fix the issue */

interface FixSnippet { label: string; code: string; lang: string }

function generateFix(check: any, evidence: any): FixSnippet | null {
  const page = evidence?.page || "";

  switch (check.id) {
    case "sitemap":
    case "sitemap2":
      return {
        label: "Create sitemap.xml",
        lang: "xml",
        code: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${page || "https://yoursite.com/"}</loc>
    <lastmod>${new Date().toISOString().split("T")[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <!-- Add more <url> entries for each important page -->
</urlset>`,
      };

    case "robots":
    case "robots2":
      return {
        label: "Create robots.txt",
        lang: "text",
        code: `User-agent: *
Allow: /

Sitemap: https://yoursite.com/sitemap.xml

# Optional: restrict private areas
# Disallow: /admin/
# Disallow: /api/`,
      };

    case "canonical":
    case "canon2":
      return {
        label: "Add canonical URL",
        lang: "html",
        code: `<!-- Add inside <head> on ${page || "each page"} -->
<link rel="canonical" href="${page || "https://yoursite.com/page"}" />`,
      };

    case "titles":
      return {
        label: "Add page title",
        lang: "html",
        code: `<!-- Add inside <head> -->
<title>Descriptive Page Title — Your Site Name</title>`,
      };

    case "nav":
      return {
        label: "Add navigation landmark",
        lang: "html",
        code: `<nav aria-label="Main navigation">
  <a href="/">Home</a>
  <a href="/products">Products</a>
  <a href="/about">About</a>
  <a href="/contact">Contact</a>
</nav>`,
      };

    case "links":
      return {
        label: "Add crawlable internal links",
        lang: "html",
        code: `<nav aria-label="Related pages">
  <a href="/features">Explore features</a>
  <a href="/pricing">View pricing</a>
  <a href="/docs">Read documentation</a>
</nav>`,
      };

    case "main":
      return {
        label: "Add main landmark",
        lang: "html",
        code: `<main>
  <h1>Page Title</h1>
  <!-- Your primary page content here -->
</main>`,
      };

    case "hf":
      return {
        label: "Add header and footer",
        lang: "html",
        code: `<header>
  <nav aria-label="Main">
    <a href="/">Home</a>
  </nav>
</header>

<main>
  <!-- Page content -->
</main>

<footer>
  <p>&copy; ${new Date().getFullYear()} Your Company</p>
</footer>`,
      };

    case "h1":
      return {
        label: "Fix heading structure",
        lang: "html",
        code: `<!-- Use exactly ONE h1 per page -->
<h1>Primary Page Heading</h1>

<!-- Use h2 for major sections -->
<h2>Section Title</h2>
<h3>Subsection</h3>`,
      };

    case "hier":
      return {
        label: "Fix heading hierarchy",
        lang: "html",
        code: `<!-- [Avoid] Don't skip levels -->
<h1>Title</h1>
<h4>Subsection</h4> <!-- Skips h2, h3! -->

<!-- [Recommended] Use sequential levels -->
<h1>Title</h1>
<h2>Section</h2>
<h3>Subsection</h3>`,
      };

    case "native":
      return {
        label: "Use native elements",
        lang: "html",
        code: `<!-- [Avoid] Non-native clickable -->
<div onclick="doSomething()">Click me</div>

<!-- [Recommended] Use a button -->
<button type="button" onclick="doSomething()">Click me</button>

<!-- [Recommended] Or a link for navigation -->
<a href="/destination">Go somewhere</a>`,
      };

    case "named":
    case "names":
      return {
        label: "Add accessible names",
        lang: "html",
        code: `<!-- For icon-only buttons -->
<button aria-label="Close menu">
  <svg><!-- icon --></svg>
</button>

<!-- For links -->
<a href="/cart" aria-label="View shopping cart">
  <svg><!-- cart icon --></svg>
</a>`,
      };

    case "ctx":
    case "lang":
      return {
        label: "Declare page language",
        lang: "html",
        code: `<html lang="en">
  <!-- For other languages: lang="es", lang="fr", lang="de", etc. -->`,
      };

    case "generic":
      return {
        label: "Use descriptive labels",
        lang: "html",
        code: `<!-- [Avoid] Ambiguous -->
<a href="/pricing">Learn More</a>

<!-- [Recommended] Descriptive -->
<a href="/pricing">View pricing plans</a>

<!-- [Recommended] Or use aria-label for context -->
<a href="/pricing" aria-label="Learn more about pricing plans">
  Learn More
</a>`,
      };

    case "dup":
      return {
        label: "Make labels unique per destination",
        lang: "html",
        code: `<!-- [Avoid] Same label, different destinations -->
<a href="/product-a">Learn More</a>
<a href="/product-b">Learn More</a>

<!-- [Recommended] Unique labels -->
<a href="/product-a">Learn more about Product A</a>
<a href="/product-b">Learn more about Product B</a>`,
      };

    case "flabel":
      return {
        label: "Label form fields",
        lang: "html",
        code: `<!-- Option 1: label with for attribute -->
<label for="email">Email address</label>
<input id="email" type="email" name="email" autocomplete="email" />

<!-- Option 2: aria-label -->
<input type="email" aria-label="Email address" autocomplete="email" />

<!-- Option 3: wrapping label -->
<label>
  Email address
  <input type="email" name="email" autocomplete="email" />
</label>`,
      };

    case "fauto":
      return {
        label: "Add autocomplete attributes",
        lang: "html",
        code: `<input type="email" autocomplete="email" />
<input type="tel" autocomplete="tel" />
<input type="password" autocomplete="current-password" />
<!-- For new passwords: autocomplete="new-password" -->`,
      };

    case "fsubmit":
      return {
        label: "Add explicit form submit button",
        lang: "html",
        code: `<form action="/api/contact" method="post">
  <label for="message">Message</label>
  <textarea id="message" name="message" required></textarea>
  <button type="submit">Send message</button>
</form>`,
      };

    case "fact":
      return {
        label: "Declare form action endpoint",
        lang: "html",
        code: `<form action="/api/submit" method="post">
  <!-- Form inputs -->
  <button type="submit">Submit</button>
</form>`,
      };

    case "schema":
      return {
        label: "Add JSON-LD structured data",
        lang: "html",
        code: `<!-- Add inside <head> or end of <body> -->
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Your Company",
  "url": "${page || "https://yoursite.com"}",
  "logo": "https://yoursite.com/logo.png",
  "sameAs": [
    "https://twitter.com/yourcompany",
    "https://linkedin.com/company/yourcompany"
  ]
}
</script>

<!-- For product pages: -->
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Product",
  "name": "Product Name",
  "description": "Product description",
  "offers": {
    "@type": "Offer",
    "price": "29.99",
    "priceCurrency": "USD"
  }
}
</script>`,
      };

    case "og":
      return {
        label: "Add OpenGraph metadata",
        lang: "html",
        code: `<!-- Add inside <head> -->
<meta property="og:title" content="Page Title" />
<meta property="og:description" content="A brief description of this page" />
<meta property="og:image" content="https://yoursite.com/og-image.jpg" />
<meta property="og:url" content="${page || "https://yoursite.com/page"}" />
<meta property="og:type" content="website" />`,
      };

    case "desc":
      return {
        label: "Add meta description",
        lang: "html",
        code: `<!-- Add inside <head> -->
<meta name="description" content="A compelling 150-160 character description of this page that helps both search engines and AI agents understand the content." />`,
      };

    case "alt":
      return {
        label: "Add image alt text",
        lang: "html",
        code: `<!-- Informative images: describe the content -->
<img src="product.jpg" alt="Blue running shoes, side view" />

<!-- Decorative images: use empty alt -->
<img src="decorative-border.png" alt="" />

<!-- Complex images: use aria-describedby -->
<img src="chart.png" alt="Q3 revenue chart" aria-describedby="chart-desc" />
<p id="chart-desc">Revenue grew 23% in Q3, reaching $4.2M.</p>`,
      };

    case "href":
      return {
        label: "Fix link destinations",
        lang: "html",
        code: `<!-- [Avoid] No real destination -->
<a href="#">Click here</a>
<a href="javascript:void(0)">Do something</a>

<!-- [Recommended] Real URL for navigation -->
<a href="/real-page">Go to page</a>

<!-- [Recommended] Button for actions -->
<button type="button" onclick="doSomething()">Do something</button>`,
      };

    case "llms":
      return {
        label: "Create llms.txt",
        lang: "text",
        code: `# Your Site Name

> Brief description of what your site does

## Documentation
- [API Docs](https://yoursite.com/docs/api)
- [Getting Started](https://yoursite.com/docs/start)

## Key Pages
- [Products](https://yoursite.com/products)
- [Pricing](https://yoursite.com/pricing)

## Policies
- Forms are never auto-submitted
- Rate limit: 60 requests/minute
- Authentication required for: /api/*`,
      };

    case "agents":
      return {
        label: "Create agents.txt",
        lang: "text",
        code: `# agents.txt — Agent interaction policy
# See https://agentsprotocol.org/agents-txt

User-agent: *
Allow-actions: browse, search, read
Disallow-actions: purchase, submit-form, create-account

Rate-limit: 60/minute
Contact: webmaster@yoursite.com

# Capabilities
Structured-data: JSON-LD
API: /api/v1 (requires auth)
MCP: /.well-known/mcp.json`,
      };

    case "mcp":
      return {
        label: "Create MCP manifest",
        lang: "json",
        code: `{
  "schema_version": "1.0",
  "name": "Your Site MCP Server",
  "description": "Model Context Protocol server for your site",
  "tools": [
    {
      "name": "search_products",
      "description": "Search the product catalog",
      "parameters": {
        "query": { "type": "string", "description": "Search query" },
        "limit": { "type": "number", "description": "Max results", "default": 10 }
      }
    }
  ],
  "resources": [
    {
      "name": "product_catalog",
      "description": "Full product catalog",
      "uri": "/api/products"
    }
  ]
}`,
      };

    default:
      return null;
  }
}

export default function FixSnippets({ findings }: { findings: any[] }) {
  const [copied, setCopied] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  if (!findings.length) return null;

  const snippets = findings.map((f: any) => ({
    check: f,
    snippet: generateFix(f, f.evidence?.[0]),
  })).filter((s) => s.snippet);

  if (!snippets.length) return null;

  const copyCode = (code: string, id: string) => {
    navigator.clipboard
      ?.writeText(code)
      .then(() => {
        setCopied(id);
        setTimeout(() => setCopied(null), 2000);
      })
      .catch(() => undefined);
  };

  return (
    <section id="fixes" className="fix-snippets">
      <div className="section-head-wrap">
        <WrenchIcon size={22} className="accent-icon" />
        <div>
          <h2>Remediation Code Snippets</h2>
          <p className="sub">Copy-paste deterministic code patterns to resolve audit findings.</p>
        </div>
      </div>

      <div className="fix-grid">
        {snippets.map(({ check, snippet }) => (
          <details key={check.id} className="fix-card" open={expanded === check.id}
            onToggle={(e) => setExpanded((e.target as HTMLDetailsElement).open ? check.id : null)}>
            <summary className="fix-card-header">
              <span className="fix-status" style={{ color: check.status === "fail" ? "var(--bad)" : "var(--warn)" }}>
                {check.status === "fail" ? <XIcon size={14} /> : <AlertTriangleIcon size={14} />}
              </span>
              <span className="fix-title">{snippet!.label}</span>
              <span className="fix-category">{check.category?.toLowerCase()}</span>
            </summary>
            <div className="fix-card-body">
              <p className="fix-desc">{check.fix}</p>
              <div className="fix-code-wrapper">
                <button className="fix-copy" onClick={() => copyCode(snippet!.code, check.id)}>
                  {copied === check.id ? (
                    <>
                      <CheckIcon size={13} /> Copied!
                    </>
                  ) : (
                    <>
                      <CopyIcon size={13} /> Copy
                    </>
                  )}
                </button>
                <pre className="fix-code"><code>{snippet!.code}</code></pre>
              </div>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
