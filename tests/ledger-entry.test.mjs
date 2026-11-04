import assert from "node:assert/strict"
import { readFile, stat } from "node:fs/promises"
import test from "node:test"

const root = new URL("../", import.meta.url)
test("withdrawn timing content has no website entries or directly served files", async () => {
  for (const path of ["index.html", "en/index.html", "sitemap.xml", "README.md"]) {
    const text = await readFile(new URL(path, root), "utf8")
    assert.doesNotMatch(text, /苏牙择时|timing-ledger|public timing ledger|suya-market-regime-ledger|\/ledger\//i, path)
  }
  for (const path of ["ledger/index.html", "ledger/assets/ledger.js", "ledger/assets/ledger.css", "suya-market-regime-ledger/index.html"]) {
    await assert.rejects(stat(new URL(path, root)), { code: "ENOENT" }, path)
  }
})
