#!/usr/bin/env node
// language: JavaScript (ESM), file: check-headers.mjs, runtime: Node 18+
// Every .mjs file in the repo (excluding node_modules) must declare its language on the first
// line (or second line when the first is a shebang): `// language: ...`.
// usage: node check-headers.mjs [dir]   (default: repo root)
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(HERE, "..")
if (!fs.existsSync(ROOT)) { console.error(`check-headers: directory not found: ${ROOT}`); process.exit(1) }
const files = []
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name === ".git") continue
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p)
    else if (e.name.endsWith(".mjs")) files.push(p)
  }
}
walk(ROOT)
if (!files.length) { console.error(`check-headers: no .mjs files under ${ROOT}`); process.exit(1) }
let errors = 0
for (const f of files.sort()) {
  const head = fs.readFileSync(f, "utf8").split(/\r?\n/).slice(0, 3)
  const idx = head[0].startsWith("#!") ? 1 : 0
  if (!/^\/\/ language:/.test(head[idx] || "")) {
    console.error(`missing "// language:" header: ${path.relative(ROOT, f)}`)
    errors++
  }
}
if (errors) { console.error(`check-headers: ${errors} file(s) without header`); process.exit(1) }
console.log(`check-headers: ${files.length} .mjs files have // language: header`)
