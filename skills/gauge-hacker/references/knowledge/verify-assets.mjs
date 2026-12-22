#!/usr/bin/env node
// language: JavaScript (ESM), file: verify-assets.mjs, runtime: Node 18+
// Validates knowledge/payloads.json (>=20 categories, non-empty payloads) and every relative
// markdown link across repo docs (code fences stripped before scanning).
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
// knowledge lives at skills/gauge-hacker/references/knowledge -> repo root is four levels up
const REPO = path.resolve(HERE, "..", "..", "..", "..")
let errors = 0

// 1. payloads.json
const db = JSON.parse(fs.readFileSync(path.join(HERE, "payloads.json"), "utf8"))
const cats = Object.entries(db.categories || {})
if (cats.length < 20) { console.error(`payloads: only ${cats.length} categories (<20)`); errors++ }
let totalPayloads = 0
for (const [name, list] of cats) {
  if (!Array.isArray(list) || list.length < 2) { console.error(`payloads: category ${name} has <2 payloads`); errors++ }
  for (const p of list) {
    if (typeof p !== "string" || !p.trim()) { console.error(`payloads: empty payload in ${name}`); errors++ }
    totalPayloads++
  }
}
console.log(`payloads.json: ${cats.length} categories, ${totalPayloads} payloads`)

// 2. internal markdown links
const scanRoots = [HERE, path.join(REPO, "docs"), path.join(REPO, "docs", "reviews"), path.join(REPO, "docs", "antigravity")]
const rootMds = fs.readdirSync(REPO).filter((f) => f.endsWith(".md")).map((f) => path.join(REPO, f))
const files = []
for (const dir of scanRoots) {
  if (!fs.existsSync(dir)) continue
  for (const f of fs.readdirSync(dir)) if (f.endsWith(".md")) files.push(path.join(dir, f))
}
files.push(...rootMds)
let links = 0
let filesChecked = 0
for (const file of [...new Set(files)]) {
  const raw = fs.readFileSync(file, "utf8")
  // ignore fenced blocks and inline code: payload snippets like [x](javascript:alert(1)) are not links
  const stripped = raw.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "")
  filesChecked++
  for (const m of stripped.matchAll(/!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
    const href = m[1].trim()
    if (/^(https?:|mailto:|data:|#)/i.test(href)) continue
    const target = href.split("#")[0]
    if (!target) continue
    links++
    let decoded = target
    try { decoded = decodeURIComponent(target) } catch {}
    const abs = path.resolve(path.dirname(file), decoded)
    if (!fs.existsSync(abs)) {
      console.error(`broken link in ${path.relative(REPO, file)}: ${href}`)
      errors++
    }
  }
}
console.log(`markdown: ${filesChecked} files scanned, ${links} relative links checked`)
if (errors) { console.error(`verify-assets: ${errors} error(s)`); process.exit(1) }
console.log("verify-assets: OK")
