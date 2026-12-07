import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"

const html = await readFile(new URL("../index.html", import.meta.url), "utf8")

test("the short biography credits the public work and keeps direct contact details in contact", () => {
  const profile = html.match(/<section id="profile"[\s\S]*?<\/section>/)?.[0] ?? ""
  const contact = html.match(/<section id="contact"[\s\S]*?<\/section>/)?.[0] ?? ""
  assert.match(profile, /我是宋伟力/)
  assert.match(profile, /湖南大学管理科学与工程博士研究生/)
  assert.match(profile, /澳大利亚国立大学统计学硕士/)
  assert.match(profile, /量化私募/)
  assert.match(profile, /AlphaForge/)
  assert.match(profile, /第二作者/)
  assert.match(profile, /AAAI 2025/)
  assert.doesNotMatch(profile, /独立管理自营资金|苏牙背后|重要合伙人|团队负责人|weilisong@hnu\.edu\.cn/)
  assert.match(contact, /weilisong@hnu\.edu\.cn/)
})

test("the method entry leads to the author's dated explanation of his trading decisions", () => {
  const notes = html.match(/<section id="notes"[\s\S]*?<\/section>/)?.[0] ?? ""
  assert.match(notes, /id="method"[\s\S]*href="\/notes\/quant-to-discretionary\/"/)
  assert.match(notes, /仓位|样本外检验/)
  assert.doesNotMatch(html, /游资|A9|A10|内部观点/)
})

test("the page leads with verifiable evidence and scoped risk language", () => {
  assert.match(html, /AlphaForge/)
  assert.match(html, /共同作者/)
  assert.match(html, /data-component="performance-teaser"/)
  assert.match(html, /个人自营研究与历史记录/)
  assert.match(html, /不募集资金|不代客理财/)
  assert.doesNotMatch(html, /21\.90%|2\.398|行业平均|千万级别/)
})
