import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"

const root = new URL("../", import.meta.url)

async function read(path) {
  return readFile(new URL(path, root), "utf8")
}

test("the homepage turns the expanded profile into a durable notes path", async () => {
  const html = await read("index.html")

  assert.match(html, /id="notes"/)
  assert.match(html, /href="\/notes\/quant-to-discretionary\/"/)
  assert.match(html, /href="\/notes\/ai-workflow\/"/)
  assert.match(html, /href="\/notes\/"/)
  assert.ok(html.indexOf('id="performance"') < html.indexOf('id="notes"'))
})

test("the notes archive exposes dated, authored, canonical articles", async () => {
  const html = await read("notes/index.html")

  assert.match(html, /<title>文章与复盘 — 宋伟力<\/title>/)
  assert.match(html, /href="https:\/\/weilisong\.com\/notes\/"/)
  assert.match(html, /为什么我从个人量化转向主观交易 \+ LLM/)
  assert.match(html, /从 GPT-3 Completion 到 Agentic Coding/)
  assert.match(html, /宋伟力/)
  assert.match(html, /<time[^>]*datetime="2026-08-06"/)
})

test("the trading pivot note preserves the GitHub Profile claims and limits", async () => {
  const html = await read("notes/quant-to-discretionary/index.html")

  assert.match(html, /<link rel="canonical" href="https:\/\/weilisong\.com\/notes\/quant-to-discretionary\/">/)
  assert.match(html, /个人量化难以持续跑赢主观交易/)
  assert.match(html, /不是否定量化/)
  assert.match(html, /主观交易 \+ AI 辅助/)
  assert.match(html, /80%/)
  assert.match(html, /量化研究/)
  assert.match(html, /20%/)
  assert.match(html, /不构成投资建议/)
  assert.match(html, /data-note-author="宋伟力"/)
})

test("the AI workflow note documents the complete progression without inflated claims", async () => {
  const html = await read("notes/ai-workflow/index.html")

  assert.match(html, /<link rel="canonical" href="https:\/\/weilisong\.com\/notes\/ai-workflow\/">/)
  assert.match(html, /GPT-3 Completion/)
  assert.match(html, /Claude Chat.*GPT Chat/s)
  assert.match(html, /Cursor/)
  assert.match(html, /Claude Code/)
  assert.match(html, /Codex/)
  assert.match(html, /Agent Systems/)
  assert.match(html, /智能的溢出/)
  assert.match(html, /Expertise/)
  assert.match(html, /Master/)
  assert.match(html, /data-note-author="宋伟力"/)
})

test("sitemap includes the public notes but no legacy routes", async () => {
  const sitemap = await read("sitemap.xml")

  assert.match(sitemap, /https:\/\/weilisong\.com\/notes\//)
  assert.match(sitemap, /https:\/\/weilisong\.com\/notes\/quant-to-discretionary\//)
  assert.match(sitemap, /https:\/\/weilisong\.com\/notes\/ai-workflow\//)
  assert.doesNotMatch(sitemap, /aboutmeCN|\/zh\//)
})

test("the archive introduces the actual writing and preserves the publication insertion point and count", async () => {
  const html = await read("notes/index.html")
  assert.match(html, /账单/)
  assert.doesNotMatch(html, /正在形成的方法论|Notes · Research · Review/)
  assert.match(html, /<div class="archive-list">/)
  const count = Number(html.match(/class="archive-heading"[\s\S]*?<span>(\d+) 篇<\/span>/)?.[1])
  assert.equal(count, (html.match(/<article class="archive-entry\b/g) ?? []).length)
  assert.match(html, /href="\/feed.xml"/)
})

test("each archive item has a linked title and the duplicate arrow is outside the tab order", async () => {
  const [html, css] = await Promise.all([read("notes/index.html"), read("assets/css/journal.css")])
  for (const entry of html.matchAll(/<article class="archive-entry\b[^"]*">([\s\S]*?)<\/article>/g)) {
    const titleUrl = entry[1].match(/<h3><a href="([^"]+)"/)?.[1]
    const arrowUrl = entry[1].match(/class="archive-entry-arrow" href="([^"]+)"/)?.[1]
    assert.ok(titleUrl)
    assert.equal(arrowUrl, titleUrl)
  }
  assert.match(css, /\.journal-page \.archive-entry-arrow\s*\{\s*display:\s*none;/)
})
