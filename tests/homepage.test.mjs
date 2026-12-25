import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFile } from "node:fs/promises"
import test from "node:test"

const root = new URL("../", import.meta.url)

async function read(path) {
  return readFile(new URL(path, root), "utf8")
}

function stylesheetHref(name, css) {
  const version = createHash("sha256").update(css).digest("hex").slice(0, 12)
  return `href="/assets/css/${name}.css?v=${version}"`
}

test("the first screen pairs a published personal judgment with the real account report", async () => {
  const [html, article] = await Promise.all([read("index.html"), read("notes/three-years-live-quant/index.html")])
  const hero = html.match(/<section class="hero[\s\S]*?<\/section>/)?.[0] ?? ""
  const headline = hero.match(/<h1[^>]*>([^<]+)<\/h1>/)?.[1]

  assert.match(html, /<html[^>]+lang="zh-CN"/)
  assert.ok(headline && article.includes(headline), "the opening line must come from the linked journal entry")
  assert.match(hero, /href="\/notes\/three-years-live-quant\/"/)
  assert.match(hero, /data-cta="hero-live-report" href="https:\/\/www\.suyainvestments\.com\//)
  assert.doesNotMatch(hero, /RESEARCH PIPELINE|AlphaForge|AI 2\.0/)
  const sections = ["performance", "notes", "profile", "contact"]
  const positions = sections.map((id) => html.indexOf(`id="${id}"`))
  assert.ok(positions.every((position) => position >= 0))
  assert.deepEqual(positions, [...positions].sort((a, b) => a - b))
  for (const anchor of ["method", "suya-talk"]) assert.ok(html.includes(`id="${anchor}"`))
  assert.doesNotMatch(html, /id="timing-ledger"|id="ai-workflow"|id="principles"|2026 Q2|2027\s*[—-]\s*2028/)
})

test("selected essays use their published titles and dates and link to the original texts", async () => {
  const html = await read("index.html")
  const notes = html.match(/<section id="notes"[\s\S]*?<\/section>/)?.[0] ?? ""
  for (const slug of ["life-and-the-balance-sheet", "quant-to-discretionary", "ai-workflow"]) {
    const source = await read(`notes/${slug}/index.html`)
    const title = source.match(/<h1[^>]*>([^<]+)<\/h1>/)?.[1]
    const date = source.match(/<time[^>]*datetime="([^"]+)"/)?.[1]
    assert.ok(title && notes.includes(`href="/notes/${slug}/">${title}</a>`), slug)
    assert.ok(date && notes.includes(`datetime="${date}"`), slug)
  }
  assert.doesNotMatch(html, /完全自主进化|全自动闭环|重要合伙人|团队负责人/)
})

test("homepage withdraws the named timing system and its navigation", async () => {
  const html = await read("index.html")
  assert.doesNotMatch(html, /苏牙择时|timing-ledger|href="\/ledger\/"/)
})

test("homepage promotes the live report without freezing performance claims", async () => {
  const html = await read("index.html")

  assert.match(html, /data-component="performance-teaser"/)
  assert.match(html, /时间加权收益/)
  assert.match(html, /中证500/)
  assert.ok((html.match(/https:\/\/www\.suyainvestments\.com\//g) ?? []).length >= 2)
  assert.doesNotMatch(html, /Over the past 10 months|21\.90%|2\.398|industry average/i)
})

test("performance teaser progressively loads the privacy-safe live summary", async () => {
  const [html, script] = await Promise.all([read("index.html"), read("assets/js/performance-teaser.js")])

  for (const field of ["total-return", "total-excess", "max-drawdown", "as-of"]) {
    assert.match(html, new RegExp(`data-performance="${field}"`))
  }
  assert.match(html, /src="\/assets\/js\/performance-teaser\.js\?v=20261208-journal"[^>]*defer/)
  assert.match(html, /data-performance-status[^>]*role="status"[^>]*hidden/)
  assert.match(script, /https:\/\/www\.suyainvestments\.com\/api\/performance\/stats\?time_range=all/)
  assert.match(script, /returns\.formatted\.total/)
  assert.match(script, /excess_returns\.formatted\.total/)
  assert.match(script, /risk_metrics\.formatted\.max_drawdown/)
  assert.match(script, /\.textContent\s*=/)
  assert.match(script, /dataset\.status\s*=\s*"fallback"/)
  assert.doesNotMatch(script, /investor_name|INVESTOR_NAME/)
})

test("homepage keeps research authority and collaboration paths visible", async () => {
  const html = await read("index.html")

  assert.match(html, /AlphaForge/)
  assert.match(html, /https:\/\/arxiv\.org\/abs\/2406\.18394/)
  assert.match(html, /https:\/\/ojs\.aaai\.org\/index\.php\/AAAI\/article\/view\/33365/)
  assert.match(html, /mailto:weilisong@hnu\.edu\.cn/)
  assert.match(html, /href="\/connect\/research\/">投研交流/)
  assert.doesNotMatch(html, /申请投研交流/)
  assert.match(html, /href="\/connect\/research\/"/)
  assert.doesNotMatch(html, /私人投研会员|href="\/connect\/private-research\/"/)
  assert.doesNotMatch(html, /href="\/(?:publications|aboutmeCN)\//)
})

test("homepage includes baseline accessibility, responsive, and metadata support", async () => {
  const [html, css] = await Promise.all([read("index.html"), read("assets/css/landing.css")])

  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/)
  assert.match(html, /<meta name="description"/)
  assert.match(html, /<meta property="og:title"/)
  assert.ok(html.includes(stylesheetHref("landing", css)))
  assert.match(html, /class="skip-link"/)
  assert.match(html, /aria-label="主要导航"/)
  assert.match(html, /<main id="main-content"/)
  assert.doesNotMatch(html, /<img(?![^>]*\balt=)[^>]*>/)
  assert.match(css, /:focus-visible/)
  assert.match(css, /\.research-feature,\s*\.research-card\s*\{[^}]*min-width:\s*0;/s)
  assert.match(css, /@media \(max-width: 760px\)/)
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/)
})

test("published pages reference the current stylesheet versions even when prior CSS is cached", async () => {
  const sitemap = await read("sitemap.xml")
  const pages = [...sitemap.matchAll(/<loc>https:\/\/weilisong\.com\/([^<]*)<\/loc>/g)]
    .map(match => match[1] + "index.html")
  const landing = stylesheetHref("landing", await read("assets/css/landing.css"))
  const journal = stylesheetHref("journal", await read("assets/css/journal.css"))
  for (const page of [...pages, "404.html", "aboutmeCN/index.html", "zh/index.html", "connect/private-research/index.html"]) {
    const html = await read(page)
    assert.ok(html.includes(landing), page + " uses stale landing CSS")
    if (html.includes("/assets/css/journal.css")) {
      assert.ok(html.includes(journal), page + " uses stale journal CSS")
    }
  }
})

test("the reading layout keeps a responsive portrait, visible keyboard focus and chart fallback", async () => {
  for (const path of ["index.html", "en/index.html", "notes/index.html"]) {
    assert.match(await read(path), /href="\/assets\/css\/journal\.css[^"]*"/)
  }
  const css = await read("assets/css/journal.css")
  assert.match(css, /@media \(max-width: 760px\)/)
  assert.match(css, /:focus-visible/)
  assert.match(css, /\[data-status="fallback"\]/)
  assert.match(css, /@media print/)
})
