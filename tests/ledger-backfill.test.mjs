import assert from "node:assert/strict"
import { stat } from "node:fs/promises"
import test from "node:test"

// The public renderer was withdrawn; the independent ledger retains its own validation.
test("withdrawn website no longer serves the retrospective renderer", async () => {
  for (const path of ["../ledger/index.html", "../ledger/assets/ledger.js"]) {
    await assert.rejects(stat(new URL(path, import.meta.url)), { code: "ENOENT" })
  }
})
