import assert from "node:assert/strict"
import { readFile, readdir } from "node:fs/promises"
import test from "node:test"

const root = new URL("../", import.meta.url)
const read = path => readFile(new URL(path, root), "utf8")
const folders = await readdir(new URL("notes/", root), { withFileTypes: true })
const articles = await Promise.all(folders.filter(entry => entry.isDirectory())
  .map(entry => read("notes/" + entry.name + "/index.html")))

test("narrow archive headlines provide a full-height tap target without covering the summary", async () => {
  const css = await read("assets/css/journal.css")
  const mobile = css.slice(css.indexOf("@media (max-width: 760px)"))
  assert.match(mobile, /\.archive-entry h3 a\s*\{[^}]*min-height: 2\.75rem/)
  assert.match(mobile, /\.archive-entry h3 a::after\s*\{[^}]*top: \.75rem/)
})

test("long notes have a mobile link to a focusable index and a visible current section", async () => {
  for (const article of articles) {
    const hasChapters = /<aside class="note-toc"[^>]*aria-label="文章目录"/.test(article)
    assert.equal(article.includes('href="#contents"'), hasChapters)
    if (hasChapters) assert.match(article, /<aside [^>]*id="contents"[^>]*tabindex="-1"/)
  }
  const script = await read("assets/js/journal.js")
  assert.match(script, /setAttribute\("aria-current", "location"\)/)
  assert.match(script, /removeAttribute\("aria-current"\)/)
  const css = await read("assets/css/landing.css")
  assert.match(css, /\.note-toc a\[aria-current="location"\]/)
  assert.match(css, /@media \(max-width: 760px\)[\s\S]*\.note-index-link/)
})

test("note illustrations reserve the exact intrinsic aspect ratio before loading", async () => {
  for (const html of articles) {
    for (const [tag, path] of html.matchAll(/<img [^>]*src="\/(images\/[^"]+\.png)"[^>]*>/g)) {
      const png = await readFile(new URL(path, root))
      assert.equal(Number(tag.match(/width="(\d+)"/)?.[1]), png.readUInt32BE(16), path)
      assert.equal(Number(tag.match(/height="(\d+)"/)?.[1]), png.readUInt32BE(20), path)
    }
  }
})
