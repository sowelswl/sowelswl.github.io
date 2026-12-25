import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"

test("reading refinements are scoped to the archive and article pages", async () => {
  const css = await readFile(new URL("../assets/css/landing.css", import.meta.url), "utf8")
  assert.match(css, /\.note-page \.note-body p\s*\{[^}]*line-height:\s*1\.85/)
  assert.match(css, /\.note-page \.note-toc a:focus-visible/)
  assert.match(css, /\.notes-archive-hero\s*\{[^}]*border-bottom:/)
})
