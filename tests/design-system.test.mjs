import assert from "node:assert/strict"
import { readFile, readdir } from "node:fs/promises"
import test from "node:test"

const root = new URL("../", import.meta.url)
const read = (path) => readFile(new URL(path, root), "utf8")
const editions = ["index.html", "en/index.html"]
const noteFolders = (await readdir(new URL("notes/", root), { withFileTypes: true })).filter(entry => entry.isDirectory())
const pages = [...editions, "notes/index.html", ...noteFolders.map(entry => `notes/${entry.name}/index.html`),
  "connect/research/index.html", "connect/private-research/index.html", "404.html", "site-info/index.html"]

test("every reading page shares an accessible navigation, locally served type and working footer destinations", async () => {
  for (const page of pages) {
    const html = await read(page)
    assert.match(html, /<header class="journal-header"/, page)
    assert.match(html, /<button[^>]*aria-controls="site-menu"[^>]*aria-expanded="false"[^>]*hidden/, page)
    assert.match(html, /<nav id="site-menu"[^>]+aria-label=/, page)
    assert.match(html, /<script src="\/assets\/js\/journal\.js[^"]*" defer/, page)
    assert.match(html, /<a class="skip-link" href="#([^"]+)"/, page)
    const target = html.match(/class="skip-link" href="#([^"]+)"/)[1]
    assert.ok(html.includes(`id="${target}"`), page)
    for (const id of ["privacy", "terms"]) assert.ok(html.includes(`href="/site-info/#${id}`), page)
    for (const marker of ['rel="icon"', 'property="og:image"', 'name="description"']) assert.ok(html.includes(marker), page)
    assert.doesNotMatch(html, /fonts\.googleapis|fonts\.gstatic|family=Newsreader/, page)
  }
  const info = await read("site-info/index.html")
  for (const id of ["privacy", "terms"]) assert.ok(info.includes(`id="${id}"`))
})

test("typography, hero paint, spacing, focus and reduced motion use the specified design values", async () => {
  const css = await read("assets/css/landing.css")
  const home = await read("assets/css/journal.css")
  assert.match(css, /@font-face\s*\{[^}]*font-family:\s*["']?Geist/)
  assert.match(css, /--heading-1:\s*600 3\.75rem\/1 /)
  assert.match(css, /--button-md:\s*600 1rem\/1\.5rem /)
  assert.match(css, /linear-gradient\(90deg,\s*#000000,\s*#666666\)/)
  assert.match(css, /backdrop-filter:\s*blur\(/)
  assert.match(css, /100dvh/)
  assert.match(css, /cubic-bezier\(0\.22,\s*1,\s*0\.36,\s*1\)/)
  assert.match(css, /prefers-reduced-motion:\s*reduce/)
  assert.match(css, /:focus-visible/)
  assert.match(home, /\[data-status="loading"\]/)
  assert.match(home, /\[data-status="fallback"\]/)
  assert.doesNotMatch(css + home, /Newsreader|DM Sans|Arial|Helvetica|radial-gradient|font-style:\s*italic/)
  const font = await readFile(new URL("assets/fonts/geist.woff2", root))
  assert.equal(font.toString("ascii", 0, 4), "wOF2")
})

test("both editions place documented proof and the report first, then the author's two-line reflection and six reading questions", async () => {
  for (const path of editions) {
    const html = await read(path)
    const hero = html.match(/<section class="hero[\s\S]+?<\/section>/)[0]
    assert.match(hero, /<figcaption>[\s\S]+?<time datetime="2023-10">/)
    const primary = hero.match(/<a class="report-link" data-cta="hero-live-report" href="([^"]+)">([^<]+)/)
    assert.ok(primary, path)
    assert.ok(html.includes(`data-cta="closing-live-report" href="${primary[1]}">${primary[2]}`), path)
    const quote = html.match(/<blockquote[^>]*data-tagline[^>]*>([\s\S]*?)<\/blockquote>/)?.[1] ?? ""
    assert.ok((quote.match(/class="quote-line"/g) ?? []).length >= 2, path)
    assert.ok(html.indexOf('id="performance"') < html.indexOf("data-tagline"), path)
    assert.ok(html.indexOf("data-tagline") < html.indexOf('id="profile"'), path)
    const guide = html.match(/<dl class="reading-guide">([\s\S]*?)<\/dl>/)?.[1] ?? ""
    assert.equal((guide.match(/<dt>/g) ?? []).length, 6, path)
    assert.equal((guide.match(/<dd>/g) ?? []).length, 6, path)
    assert.ok(html.includes("data-reveal"), path)
  }
  const home = await read("index.html")
  const essay = await read("notes/life-and-the-balance-sheet/index.html")
  const quote = home.match(/<blockquote[^>]*data-tagline[^>]*>([\s\S]*?)<\/blockquote>/)[1]
  assert.ok(essay.includes(quote.replace(/<[^>]+>/g, "").replace(/\s+/g, "")))
})


test("navigation and reading effects have keyboard, progressive enhancement and motion preference paths", async () => {
  const js = await read("assets/js/journal.js")
  const css = await read("assets/css/landing.css")
  const home = await read("assets/css/journal.css")
  for (const behavior of ["Escape", "Tab", "aria-expanded", "inert", "IntersectionObserver", "requestAnimationFrame", "prefers-reduced-motion", "Intl.Segmenter"]) {
    assert.ok(js.includes(behavior), behavior)
  }
  assert.match(css, /translateY\(2rem\)/)
  assert.match(css, /opacity 700ms var\(--base-curve\)/)
  assert.match(home, /\.tagline-active \.quote-word\.read\s*\{\s*opacity: 1/)
  assert.match(home, /prefers-reduced-motion: reduce[\s\S]*\.tagline-active \.quote-word \{ opacity: 1/)
  assert.doesNotMatch(home, /(^|})\s*\.quote-line\s*\{[^}]*opacity:\s*0/)
})

test("the shared identity and directional icons resolve to local, licensed assets", async () => {
  for (const name of ["arrow-right", "arrow-up-right", "arrow-left"]) {
    assert.match(await read("assets/icons/" + name + ".svg"), /<path d=/)
  }
  assert.match(await read("assets/icons/LICENSE"), /Phosphor/)
  assert.match(await read("assets/fonts/OFL.txt"), /SIL OPEN FONT LICENSE/i)
  assert.match(await read("images/weili-mark.svg"), /viewBox="0 0 48 48"/)
  for (const page of pages) assert.ok((await read(page)).includes('href="/images/weili-mark.svg"'), page)
})

test("the portrait crop leaves headroom in both layouts and the share card uses the same portrait and identity", async () => {
  const css = await read("assets/css/journal.css")
  assert.match(css, /\.portrait-picture img\s*\{[^}]*object-position:\s*50% 4%/)
  assert.doesNotMatch(css, /@media \(max-width: 760px\)[\s\S]*object-position:\s*50% 1[5-9]%/)
  const cover = await read("images/social/og-home.svg")
  for (const text of ["Geist", "#275d48", "../weilisong-portrait-640.webp", "小资金船小好掉头", "Weili Song"]) assert.ok(cover.includes(text), text)
  assert.match(await read("sitemap.xml"), /<loc>https:\/\/weilisong\.com\/site-info\/<\/loc>/)
})

test("homepage portraits keep the original color in every layout", async () => {
  const css = await read("assets/css/journal.css")
  const portraitRules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, selector]) => /\.portrait-(?:picture|print)\b/.test(selector))
  assert.ok(portraitRules.length > 0)
  for (const [, , declarations] of portraitRules) {
    assert.doesNotMatch(declarations, /\bfilter\s*:[^;}]*\b(?:grayscale|saturate|sepia)\(/i)
  }
})

test("the share card displays the supplied color portrait directly", async () => {
  const svg = await read("images/social/og-home.svg")
  const portrait = svg.match(/<image\b[^>]*href="\.\.\/weilisong-portrait-640\.webp"[^>]*>/)?.[0]
  assert.ok(portrait)
  assert.doesNotMatch(portrait, /\bfilter\s*=/i)
})

test("bilingual headlines offer deliberate phrase boundaries and shorter notes omit repeated navigation", async () => {
  for (const [path, nextPhrase] of [["index.html", "船小好掉头。"], ["en/index.html", "gives me"]]) {
    const html = await read(path)
    assert.ok(html.includes('data-wrap-before="' + nextPhrase + '"'))
  }
  const article = await read("notes/three-years-live-quant/index.html")
  assert.doesNotMatch(article, /class="note-toc" aria-label="文章信息"/)
  assert.match(await read("notes/quant-to-discretionary/index.html"), /class="note-toc" aria-label="文章目录"/)
  const list = await read("notes/index.html")
  assert.doesNotMatch(list, /<span>Weili Song<\/span><\/div><div><h3>/)
})

test("the three reading steps link directly to their explanations and the headline copy obeys the hero width cap", async () => {
  for (const path of editions) {
    const html = await read(path)
    const steps = html.match(/<ol class="reading-steps">([\s\S]*?)<\/ol>/)?.[1] ?? ""
    const targets = [...steps.matchAll(/href="#([^"]+)"/g)].map(match => match[1])
    assert.deepEqual(targets, ["guide-return", "guide-excess", "guide-drawdown"])
    for (const id of targets) assert.ok(html.includes('id="' + id + '"'), path)
  }
  const css = await read("assets/css/journal.css")
  assert.match(css, /\.entry-intro\s*\{[^}]*max-width: var\(--hero-measure\)/)
})
