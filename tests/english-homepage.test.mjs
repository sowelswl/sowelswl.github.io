import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"

const html = await readFile(new URL("../en/index.html", import.meta.url), "utf8")

test("the English opening presents the same personal account and links its Chinese source", () => {
  const hero = html.match(/<section class="hero[\s\S]*?<\/section>/)?.[0] ?? ""
  assert.match(html, /<html[^>]+lang="en"/)
  assert.match(hero, /<h1[^>]*>A small account gives me room to move\.<\/h1>/)
  assert.match(hero, /href="\/notes\/three-years-live-quant\/"[^>]*hreflang="zh-CN"/)
  assert.match(hero, /in Chinese/i)
  assert.match(hero, /data-cta="hero-live-report" href="https:\/\/www\.suyainvestments\.com\//)
  assert.doesNotMatch(hero, /Research Pipeline|AlphaForge|RSI iteration/i)
  assert.doesNotMatch(html, /id="ai-workflow"|2027\s*[—-]\s*2028/)
})

test("the English biography attributes the paper and describes the author's actual degrees", () => {
  const profile = html.match(/<section id="profile"[\s\S]*?<\/section>/)?.[0] ?? ""
  assert.match(profile, /doctoral researcher in Management Science and Engineering at Hunan University/i)
  assert.match(profile, /Master of Statistics from the Australian National University/i)
  assert.match(profile, /second author/i)
  assert.match(profile, /AlphaForge/)
  assert.match(profile, /AAAI 2025/)
  assert.doesNotMatch(html, /fully autonomous|team lead/i)
})

test("English readers reach the portfolio and writing before the academic biography", () => {
  for (const id of ["profile", "method", "notes", "performance", "contact"]) {
    assert.ok(html.includes(`id="${id}"`))
  }
  assert.ok(html.indexOf('id="performance"') < html.indexOf('id="notes"'))
  assert.ok(html.indexOf('id="notes"') < html.indexOf('id="profile"'))
})

test("the English edition retains live evidence and Chinese navigation", () => {
  assert.match(html, /data-component="performance-teaser"/)
  assert.match(html, /data-cta="hero-live-report"/)
  assert.match(html, /utm_campaign=personal_site_en/)
  assert.match(html, /not personalized investment advice/i)
  assert.match(html, /href="\/"[^>]*hreflang="zh-CN"[^>]*>中文</)
})
