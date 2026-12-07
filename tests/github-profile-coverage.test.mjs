import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"

const root = new URL("../", import.meta.url)

async function read(path) {
  return readFile(new URL(path, root), "utf8")
}

test("the site and its structured metadata identify the author and the personal trading record", async () => {
  const html = await read("index.html")
  const metadata = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])
  assert.match(html, /<title>[^<]*宋伟力[^<]*实盘[^<]*<\/title>/)
  assert.match(metadata.name, /宋伟力/)
  assert.equal(metadata.author.name, "宋伟力")
  assert.equal(metadata.author.alternateName, "Weili Song")
  assert.match(html, /<header[^>]*>[\s\S]*?Weili Song[\s\S]*?<\/header>/)
  assert.doesNotMatch(html, /苏牙的主理人|https:\/\/github\.com\/sowelswl\/suya-market-regime-ledger/)
})

test("AI remains a reading topic with a source of its own", async () => {
  const html = await read("index.html")
  const hero = html.match(/<section class="hero[\s\S]*?<\/section>/)?.[0] ?? ""
  assert.match(html, /href="\/notes\/ai-workflow\/"/)
  assert.doesNotMatch(hero, /AI 2\.0|RSI|GPT-3 Completion|智能的溢出/)
  assert.doesNotMatch(html, /id="ai-workflow"/)
})
