import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"

test("the personal ledger displays delayed retrospective records separately from prospective verification", async () => {
  const html = await readFile(new URL("../ledger/index.html", import.meta.url), "utf8")
  const script = await readFile(new URL("../ledger/assets/ledger.js", import.meta.url), "utf8")
  assert.match(html, /id="retrospective-list"/)
  assert.match(html, /事后补录/)
  assert.match(html, /不计入事前验证或事前绩效/)
  assert.match(script, /renderRetrospective\(data\.retrospective_signals\)/)
  assert.match(script, /raw\.githubusercontent\.com\/sowelswl\/suya-market-regime-ledger\/main\/docs\/data\/index\.json/)
  const { retrospectiveRows } = await import("../ledger/assets/ledger.js")
  const result = retrospectiveRows({ recorded_at: "2026-10-20T14:37:40Z", records: [
    { as_of_trade_date: "2026-10-09", status: "retrospective", signal_label: "弱多" },
    { as_of_trade_date: "2026-10-19", status: "awaiting_observations" },
  ] })
  assert.equal(result[0].state, "弱多")
  assert.match(result[1].state, /等待.*5/)
  assert.ok(result.every((row) => row.evidence === "事后补录 · 无事前证明"))
})
