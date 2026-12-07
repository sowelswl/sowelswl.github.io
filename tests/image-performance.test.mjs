import assert from "node:assert/strict"
import { readFile, stat } from "node:fs/promises"
import test from "node:test"

const root = new URL("../", import.meta.url)

test("both openings use the author's responsive portrait without delaying the first screen", async () => {
  for (const path of ["index.html", "en/index.html"]) {
    const html = await readFile(new URL(path, root), "utf8")
    const hero = html.match(/<section class="hero[\s\S]*?<\/section>/)?.[0] ?? ""
    assert.match(hero, /weilisong-portrait-640\.webp 640w/)
    assert.match(hero, /weilisong-portrait-960\.webp 960w/)
    assert.match(hero, /sizes="[^"]+"/)
    assert.match(hero, /width="960" height="1441"/)
    assert.match(hero, /alt="(?:宋伟力个人照片|Portrait of Weili Song)"/)
    assert.doesNotMatch(hero, /loading="lazy"|hero-capability-panel/)
    assert.equal((html.match(/class="portrait-picture"/g) ?? []).length, 1)
  }
})

test("responsive WebP portraits stay within the homepage performance budget", async () => {
  const small = await stat(new URL("images/weilisong-portrait-640.webp", root))
  const large = await stat(new URL("images/weilisong-portrait-960.webp", root))

  assert.ok(small.size < 150_000, `640px portrait is ${small.size} bytes`)
  assert.ok(large.size < 260_000, `960px portrait is ${large.size} bytes`)
  assert.ok(small.size < large.size)
})
