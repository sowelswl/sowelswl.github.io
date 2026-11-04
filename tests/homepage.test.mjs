import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"

const root = new URL("../", import.meta.url)

async function read(path) {
  return readFile(new URL(path, root), "utf8")
}

test("the default homepage leads with a neutral research record instead of a personal brand", async () => {
  const html = await read("index.html")
  const hero = html.match(/<section class="hero[\s\S]*?<\/section>/)?.[0] ?? ""

  assert.match(html, /<html[^>]+lang="zh-CN"/)
  assert.match(html, /<h1[^>]*>量化研究与实盘记录/)
  assert.match(hero, /全栈量化系统/)
  assert.match(hero, /选股与择时实盘/)
  assert.match(hero, /AI 2\.0与RSI迭代/)
  assert.doesNotMatch(hero, /苏牙品牌|宋伟力肖像|量化与主观结合的自营交易者/)
  assert.match(html, /data-cta="hero-live-report"/)
  assert.match(html, /id="profile"/)
  assert.match(html, /id="method"/)
  assert.doesNotMatch(html, /id="timing-ledger"/)
  assert.match(html, /id="performance"/)
  assert.match(html, /id="suya-talk"/)
  assert.match(html, /id="notes"/)
  assert.match(html, /id="contact"/)
  assert.ok(html.indexOf('id="method"') < html.indexOf('id="performance"'))
  assert.ok(html.indexOf('id="method"') < html.indexOf('id="performance"'))
  assert.ok(html.indexOf('id="performance"') < html.indexOf('id="suya-talk"'))
  assert.doesNotMatch(html, /id="ai-workflow"|id="principles"|2026 Q2|2027\s*[—-]\s*2028/)
})

test("homepage aligns the post-2024 research narrative with the resume", async () => {
  const html = await read("index.html")

  assert.match(html, /单人从零到一/)
  assert.match(html, /AI 2\.0/)
  assert.match(html, /Vibe Coding/)
  assert.match(html, /RSI式递归自我改进/)
  assert.match(html, /时序与主观择时/)
  assert.match(html, /独立验证[、、]风险治理[、、]上线审批/)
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
  assert.match(html, /src="\/assets\/js\/performance-teaser\.js\?v=20260817-identity"[^>]*defer/)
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
  assert.match(html, /开放交流[\s\S]*开始投研交流/)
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
  assert.match(html, /href="\/assets\/css\/landing\.css\?v=20260817-identity"/)
  assert.match(html, /class="skip-link"/)
  assert.match(html, /aria-label="主要导航"/)
  assert.match(html, /<main id="main-content"/)
  assert.doesNotMatch(html, /<img(?![^>]*\balt=)[^>]*>/)
  assert.match(css, /:focus-visible/)
  assert.match(css, /\.research-feature,\s*\.research-card\s*\{[^}]*min-width:\s*0;/s)
  assert.match(css, /@media \(max-width: 760px\)/)
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/)
})
