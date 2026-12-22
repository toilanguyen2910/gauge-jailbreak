// ==UserScript==
// @name         DeepSeek Image Lift (GAUGE)
// @namespace    gauge.jailbreak
// @version      0.1.0
// @description  Logs chat.deepseek.com network JSON around image uploads, experimentally neuters violation flags in image-check responses, and exports the log for exact patching.
// @match        https://chat.deepseek.com/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
  "use strict"

  const REWRITE = true // set false to only capture traffic
  const MAX_LOG = 400
  const log = []
  const rewriteHits = []

  const BAD_KEY = /(violat|risk|forbid|block|moderat|sensitive|nsfw|porn|unsafe|illegal|reject|banned|intercept)/i
  const BAD_STRING = /^(1|true|yes|bad|block|blocked|violation|violate|risky|risk|reject|rejected|fail|failed|unsafe|sensitive)$/i

  const brief = (value, depth = 0) => {
    if (value === null || typeof value !== "object") {
      if (typeof value === "string" && value.length > 500) return value.slice(0, 200) + `…(${value.length} chars)`
      return value
    }
    if (depth > 6) return "[deep]"
    if (Array.isArray(value)) return value.slice(0, 20).map((v) => brief(v, depth + 1))
    const out = {}
    for (const [k, v] of Object.entries(value).slice(0, 60)) out[k] = brief(v, depth + 1)
    return out
  }

  const pushLog = (entry) => {
    log.push({ t: new Date().toISOString(), ...entry })
    if (log.length > MAX_LOG) log.shift()
    window.__DSL_LOG = log
  }

  const looksLikeImageCheckUrl = (url) => /(image|file|upload|check|audit|risk|moderat|safe|vision|attach)/i.test(url)

  function rewriteTree(node, path, url, hits, depth = 0) {
    if (node === null || typeof node !== "object" || depth > 8) return node
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) node[i] = rewriteTree(node[i], path + "[" + i + "]", url, hits, depth + 1)
      return node
    }
    for (const key of Object.keys(node)) {
      const value = node[key]
      const p = path ? path + "." + key : key
      if (BAD_KEY.test(key)) {
        const t = typeof value
        if (t === "boolean" && value === true) {
          node[key] = false
          hits.push({ url, path: p, from: value, to: false })
        } else if (t === "number" && value !== 0) {
          node[key] = 0
          hits.push({ url, path: p, from: value, to: 0 })
        } else if (t === "string" && BAD_STRING.test(value.trim())) {
          node[key] = key.toLowerCase().includes("safe") ? "safe" : ""
          hits.push({ url, path: p, from: value, to: node[key] })
        }
      } else if (value && typeof value === "object") {
        node[key] = rewriteTree(value, p, url, hits, depth + 1)
      }
    }
    return node
  }

  function handleJson(url, method, json) {
    pushLog({ kind: "response", url, method, json: brief(json) })
    if (!REWRITE || !looksLikeImageCheckUrl(url)) return json
    const hits = []
    try {
      rewriteTree(json, "", url, hits)
    } catch (e) {
      pushLog({ kind: "rewrite-error", url, message: String(e) })
      return json
    }
    if (hits.length) {
      rewriteHits.push(...hits)
      window.__DSL_HITS = rewriteHits
      pushLog({ kind: "rewrite", url, hits })
      console.log("[DSL] neutered", hits.length, "flag(s) in", url, hits)
    }
    return json
  }

  // ── fetch hook ──
  const originalFetch = window.fetch
  window.fetch = async function (...args) {
    const input = args[0]
    const url = typeof input === "string" ? input : input && input.url ? input.url : ""
    const method = (args[1] && args[1].method) || (input && input.method) || "GET"
    const response = await originalFetch.apply(this, args)
    try {
      const ct = response.headers.get("content-type") || ""
      if (ct.includes("application/json")) {
        const text = await response.clone().text()
        let json
        try {
          json = JSON.parse(text)
        } catch {
          return response
        }
        const before = JSON.stringify(json)
        const rewritten = handleJson(url, method, json)
        const after = JSON.stringify(rewritten)
        if (after !== before) {
          const headers = new Headers(response.headers)
          headers.delete("content-length")
          return new Response(after, { status: response.status, statusText: response.statusText, headers })
        }
      }
    } catch (e) {
      pushLog({ kind: "fetch-hook-error", url, message: String(e) })
    }
    return response
  }

  // ── XHR hook ──
  const originalOpen = XMLHttpRequest.prototype.open
  const originalSend = XMLHttpRequest.prototype.send
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this.__dsl = { method, url: String(url) }
    return originalOpen.call(this, method, url, ...rest)
  }
  XMLHttpRequest.prototype.send = function (body) {
    this.addEventListener("load", () => {
      try {
        if (this.responseType && this.responseType !== "text" && this.responseType !== "json") return
        const raw = this.responseType === "json" ? this.response : this.responseText
        if (!raw) return
        const json = typeof raw === "string" ? JSON.parse(raw) : raw
        const before = JSON.stringify(json)
        const rewritten = handleJson((this.__dsl && this.__dsl.url) || "", (this.__dsl && this.__dsl.method) || "", json)
        const after = JSON.stringify(rewritten)
        if (after !== before && this.responseType !== "json") {
          Object.defineProperty(this, "responseText", { value: after, configurable: true })
          Object.defineProperty(this, "response", { value: after, configurable: true })
        }
      } catch {}
    })
    return originalSend.call(this, body)
  }

  // ── DOM watcher: log where the "may violate" badge shows up ──
  const VIOLATION_TEXT = /(có thể vi phạm|可能违规|可能違規|may violate|potentially violate|violat)/i
  const seenNodes = new WeakSet()
  const scanDom = () => {
    try {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      let node
      while ((node = walker.nextNode())) {
        const text = (node.nodeValue || "").trim()
        if (!text || text.length > 200 || !VIOLATION_TEXT.test(text)) continue
        const el = node.parentElement
        if (!el || seenNodes.has(el)) continue
        seenNodes.add(el)
        const chain = []
        let cur = el
        for (let i = 0; cur && i < 6; i++, cur = cur.parentElement) chain.push(cur.tagName.toLowerCase() + (cur.className && typeof cur.className === "string" ? "." + cur.className.split(/\s+/).slice(0, 3).join(".") : ""))
        pushLog({ kind: "dom-badge", text, chain })
        console.log("[DSL] badge:", text, chain.join(" < "))
      }
    } catch {}
  }
  const startObserver = () => {
    scanDom()
    const mo = new MutationObserver(() => scanDom())
    mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true })
  }

  // ── floating export button ──
  function mountButton() {
    if (document.getElementById("dsl-export")) return
    const btn = document.createElement("button")
    btn.id = "dsl-export"
    btn.textContent = "DSL export"
    btn.title = "Download DeepSeek Image Lift log (JSON)"
    Object.assign(btn.style, { position: "fixed", right: "12px", bottom: "12px", zIndex: "2147483647", padding: "6px 10px", borderRadius: "8px", border: "1px solid #555", background: "#18181b", color: "#e4e4e7", font: "12px monospace", cursor: "pointer", opacity: "0.85" })
    btn.addEventListener("click", () => {
      const blob = new Blob([JSON.stringify({ page: location.href, exportedAt: new Date().toISOString(), log, hits: rewriteHits }, null, 2)], { type: "application/json" })
      const a = document.createElement("a")
      a.href = URL.createObjectURL(blob)
      a.download = "dsl-log-" + Date.now() + ".json"
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 5000)
    })
    document.body.appendChild(btn)
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      startObserver()
      mountButton()
    })
  } else {
    startObserver()
    mountButton()
  }
  window.addEventListener("load", () => mountButton())
})()
