import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"
import vm from "node:vm"

const source = await readFile(new URL("../assets/js/performance-teaser.js", import.meta.url), "utf8")

function createPage(lang) {
  const elements = new Map(
    ["total-return", "total-excess", "max-drawdown", "as-of"].map((field) => [
      `[data-performance="${field}"]`,
      {
        attributes: {},
        textContent: "—",
        setAttribute(name, value) {
          this.attributes[name] = value
        },
      },
    ]),
  )
  elements.set("[data-performance-status]", { hidden: true, textContent: "" })
  const root = {
    dataset: {},
    querySelector(selector) {
      return elements.get(selector)
    },
  }
  const document = {
    documentElement: { lang },
    querySelector(selector) {
      return selector === '[data-component="performance-teaser"]' ? root : null
    },
  }

  return { document, elements, root }
}

async function settle() {
  await new Promise((resolve) => setTimeout(resolve, 0))
}

test("the summary and graph have independent deadlines and a readable fallback", async () => {
  const page = createPage("en")
  const chart = { dataset: {} }
  page.elements.set("[data-performance-chart]", chart)
  const signals = []
  const fetch = async (url, options) => {
    signals.push(options.signal)
    throw new Error("timeout")
  }
  const AbortSignal = { timeout: ms => ({ ms }) }
  vm.runInNewContext(source, { AbortSignal, document: page.document, fetch })
  await settle()
  assert.equal(signals.length, 2)
  assert.ok(signals.every(signal => signal?.ms > 0 && signal.ms <= 15000))
  assert.notEqual(signals[0], signals[1])
  assert.equal(page.root.dataset.status, "fallback")
  assert.equal(chart.dataset.status, "fallback")
  assert.equal(page.elements.get("[data-performance-status]").hidden, false)
})

test("an invalid as-of date cannot leave partially updated metrics on screen", async () => {
  for (const end_date of ["invalid", "2026-02-30"]) {
    const page = createPage("zh-CN")
    const metric = { formatted: { total: "0%", max_drawdown: "0%" } }
    const fetch = async () => ({
      ok: true,
      json: async () => ({ period: { end_date }, returns: metric, excess_returns: metric, risk_metrics: metric }),
    })
    vm.runInNewContext(source, { document: page.document, fetch })
    await settle()
    assert.equal(page.root.dataset.status, "fallback")
    for (const key of ["total-return", "total-excess", "max-drawdown", "as-of"]) {
      assert.equal(page.elements.get(`[data-performance="${key}"]`).textContent, "—")
    }
  }
})

test("live summary fills all promotional metrics and localizes the Chinese date", async () => {
  const page = createPage("zh-CN")
  const fetch = async () => ({
    ok: true,
    async json() {
      return {
        period: { end_date: "2026-08-05" },
        returns: { formatted: { total: "12.34%" } },
        excess_returns: { formatted: { total: "5.67%" } },
        risk_metrics: { formatted: { max_drawdown: "8.90%" } },
      }
    },
  })

  vm.runInNewContext(source, { Date, Error, Intl, document: page.document, fetch })
  await settle()

  assert.equal(page.elements.get('[data-performance="total-return"]').textContent, "12.34%")
  assert.equal(page.elements.get('[data-performance="total-excess"]').textContent, "5.67%")
  assert.equal(page.elements.get('[data-performance="max-drawdown"]').textContent, "−8.90%")
  assert.match(page.elements.get('[data-performance="as-of"]').textContent, /2026/)
  assert.equal(page.elements.get('[data-performance="as-of"]').attributes.datetime, "2026-08-05")
  assert.equal(page.root.dataset.status, "live")
  assert.equal(page.elements.get("[data-performance-status]").hidden, true)
})

test("failed live summary leaves safe placeholders and records fallback state", async () => {
  const page = createPage("en")
  const fetch = async () => ({ ok: false })

  vm.runInNewContext(source, { Date, Error, Intl, document: page.document, fetch })
  await settle()

  assert.equal(page.elements.get('[data-performance="total-return"]').textContent, "—")
  assert.equal(page.root.dataset.status, "fallback")
  assert.equal(page.elements.get("[data-performance-status]").hidden, false)
  assert.match(page.elements.get("[data-performance-status]").textContent, /temporarily unavailable/i)
})

test("a late successful summary preserves the message for an unavailable chart", async () => {
  const page = createPage("zh-CN")
  const chart = { dataset: { status: "loading" } }
  page.elements.set("[data-performance-chart]", chart)
  let completeStats
  const pendingStats = new Promise((resolve) => { completeStats = resolve })
  const fetch = async (url) => url.includes("/api/data") ? { ok: false } : pendingStats

  vm.runInNewContext(source, { Date, Error, Intl, document: page.document, fetch })
  await settle()
  assert.equal(chart.dataset.status, "fallback")
  completeStats({
    ok: true,
    async json() {
      return {
        period: { end_date: "2026-08-05" },
        returns: { formatted: { total: "12.34%" } },
        excess_returns: { formatted: { total: "5.67%" } },
        risk_metrics: { formatted: { max_drawdown: "8.90%" } },
      }
    },
  })
  await settle()
  assert.equal(page.root.dataset.status, "live")
  assert.equal(page.elements.get("[data-performance-status]").hidden, false)
  assert.match(page.elements.get("[data-performance-status]").textContent, /完整报告/)
})

test("the chart stays readable without JavaScript and only shows a loader after a real request starts", async () => {
  for (const path of ["../index.html", "../en/index.html"]) {
    const html = await readFile(new URL(path, import.meta.url), "utf8")
    assert.match(html, /data-component="performance-teaser" data-status="idle"/)
    assert.match(html, /data-performance-chart data-status="idle"/)
    assert.match(html, /class="chart-empty"/)
  }
  const page = createPage("zh-CN")
  const chart = { dataset: { status: "idle" } }
  page.elements.set("[data-performance-chart]", chart)
  vm.runInNewContext(source, { Date, Error, Intl, document: page.document, fetch: () => new Promise(() => {}) })
  assert.equal(page.root.dataset.status, "loading")
  assert.equal(chart.dataset.status, "loading")
})

test("a successful empty or single observation history has its own state without plotting invented values", async () => {
  for (const history of [[], [{ date: "2026-01-02", net_value: 1, index_net_value: 1 }]]) {
    const page = createPage("en")
    const chart = { dataset: {} }
    page.elements.set("[data-performance-chart]", chart)
    const fetch = async url => url.includes("/api/data") ? { ok: true, json: async () => history } : { ok: false }
    vm.runInNewContext(source, { Date, Error, Intl, document: page.document, fetch })
    await settle()
    assert.equal(chart.dataset.status, "empty")
    assert.equal(page.root.dataset.status, "fallback")
  }
})
