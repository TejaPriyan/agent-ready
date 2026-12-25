import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const SITE_URL = "https://tejapriyan-agent-ready.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "AGENT READY — Deterministic Website Audit for the Agentic Web",
  description:
    "Deterministic website audit for AI agent readiness. Analyzes discoverability, landmarks, semantic clarity, interactive actions, forms, JSON-LD machine data, accessibility, and llms.txt, agents.txt, and MCP protocols with copy-paste fixes.",
  keywords: [
    "agent ready",
    "agentic web",
    "website audit",
    "llms.txt",
    "agents.txt",
    "MCP",
    "model context protocol",
    "accessibility",
    "structured data",
    "SEO",
    "GEO",
    "AEO",
    "web agents",
  ],
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "AGENT READY",
    title: "AGENT READY — Is your website ready for the agentic web?",
    description:
      "Audit llms.txt, agents.txt, MCP manifests, semantic HTML landmarks, interactive controls, and structured data deterministically with zero LLM hallucination.",
  },
  twitter: {
    card: "summary_large_image",
    title: "AGENT READY — Agentic Web Readiness Auditor",
    description:
      "Deterministic 8-category website audit for AI agents: llms.txt, agents.txt, MCP, JSON-LD, accessibility, and copy-paste remediation code.",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "AGENT READY",
      url: SITE_URL,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Web Browser",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      description:
        "Deterministic website auditor that evaluates up to 25 pages across 8 agent-readiness categories including llms.txt, agents.txt, MCP manifests, semantic HTML landmarks, forms, structured data, and accessibility.",
      author: {
        "@type": "Person",
        name: "Teja Priyan",
        url: "https://github.com/TejaPriyan",
      },
      featureList: [
        "Deterministic 8-category weighted agent-readiness scoring",
        "SSRF-hardened crawler inspecting up to 25 public pages",
        "llms.txt, agents.txt, and .well-known/mcp.json protocol verification",
        "Agent View Simulator, Crawl Topology Map, and Remediation Code Generator",
        "JSON, CSV, printable PDF, and live Markdown badge export",
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "Does AGENT READY use an LLM to guess my score?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "No. Every check in AGENT READY is 100% deterministic HTML, HTTP, and protocol inspection with concrete page-level evidence and reproducible weighted scoring.",
          },
        },
        {
          "@type": "Question",
          name: "Which agentic web protocols does AGENT READY check?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "It checks /robots.txt, /sitemap.xml, /llms.txt, /agents.txt, and /.well-known/mcp.json alongside Schema.org JSON-LD and Open Graph metadata.",
          },
        },
        {
          "@type": "Question",
          name: "How does AGENT READY protect against SSRF and unsafe crawling?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "It validates DNS answers against private, loopback, link-local, and CGNAT IP ranges at lookup and connect time, restricts requests to HTTP/HTTPS ports 80 and 443, caps response sizes, and honors robots.txt.",
          },
        },
        {
          "@type": "Question",
          name: "Can AGENT READY generate missing llms.txt, agents.txt, and mcp.json files?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. After auditing any site or viewing the live demo report, the built-in Protocol Generator synthesizes tailored llms.txt, agents.txt, and mcp.json starter manifests ready to copy or download.",
          },
        },
      ],
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
