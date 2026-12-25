import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"

const root = new URL("../", import.meta.url)
const css = await readFile(new URL("assets/css/journal.css", root), "utf8")
const mobile = css.slice(css.indexOf("@media (max-width: 760px)"))

test("the river illustration is local, lightweight, decorative and omitted in print", async () => {
  const path = "images/river-sail.webp"
  const image = await readFile(new URL(path, root))
  assert.equal(image.toString("ascii", 8, 12), "WEBP")
  assert.ok(image.length < 300 * 1024)
  assert.ok(css.includes('url("/' + path + '")'))
  assert.match(css, /\.journal-hero::before\s*\{[^}]*pointer-events: none/)
  assert.match(mobile, /\.journal-hero::before\s*\{[^}]*background-size:/)
  assert.match(css, /@media print[\s\S]*\.journal-hero::before[^}]*display: none/)
})

test("the author's portrait keeps a square crop beside the byline on both editions", async () => {
  for (const page of ["index.html", "en/index.html"]) {
    const html = await readFile(new URL(page, root), "utf8")
    assert.match(html, /<figure class="portrait-print">[\s\S]*?weilisong-portrait-960.webp[\s\S]*?<figcaption>/)
  }
  assert.match(css, /\.portrait-print\s*\{[^}]*display: flex/)
  assert.match(css, /\.portrait-picture img\s*\{[^}]*aspect-ratio: 1\s*;/)
  assert.doesNotMatch(mobile, /\.portrait-picture img\s*\{[^}]*aspect-ratio:/)
})

test("on narrow screens long metric labels share the available height above the values", () => {
  assert.match(mobile, /\.account-metrics > div[^{}]*\{[^}]*grid-template-rows: 1fr auto/)
  assert.match(mobile, /\.account-metrics dd[^{}]*\{[^}]*white-space: nowrap/)
})

test("wide screens place the chart alongside the introduction and measurements", () => {
  assert.match(css, /@media \(min-width: [^)]+\)[^{]*\{[^@]*\.account-chart\s*\{[^}]*grid-row: 1 \/ span 3/)
  assert.match(css, /\.account-chart[^{}]*\[data-status="fallback"\][^{]*\.chart-missing\s*\{ display: block/)
})

test("reading pages give prose room and distinguish article links without relying on hover", async () => {
  const shared = await readFile(new URL("assets/css/landing.css", root), "utf8")
  assert.match(shared, /\.note-body p[^{]*\{[^}]*line-height: 1\.75/)
  assert.match(css, /\.journal-entry[^{}]*\.archive-entry[^{}]*a::after\s*\{[^}]*arrow-right\.svg/)
  assert.match(css, /\.journal-entry a:focus-visible[^{}]*\{[^}]*text-decoration: underline/)
})

test("long English headlines and article tables have responsive space", async () => {
  const shared = await readFile(new URL("assets/css/landing.css", root), "utf8")
  assert.match(css, /:lang\(en\) \.journal-hero h1\s*\{[^}]*font: var\(--heading-2\)/)
  assert.match(shared, /\.note-body table\s*\{[^}]*display: block[^}]*overflow-x: auto/)
})
