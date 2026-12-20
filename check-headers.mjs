#!/usr/bin/env node
// language: JavaScript (ESM), file: check-headers.mjs, runtime: Node 18+
// Every .mjs file in the repo (excluding node_modules) must declare its language on the first
// line (or second line when the first is a shebang): `// language: ...`.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const files = []
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name === ".git") continue
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p)
    else if (e.name.endsWith(".mjs")) files.push(p)
  }
}
walk(HERE)
let errors = 0
for (const f of files.sort()) {
  const head = fs.readFileSync(f, "utf8").split(/\r?\n/).slice(0, 3)
  const idx = head[0].startsWith("#!") ? 1 : 0
  if (!/^\/\/ language:/.test(head[idx] || "")) {
    console.error(`missing "// language:" header: ${path.relative(HERE, f)}`)
    errors++
  }
}
if (errors) { console.error(`check-headers: ${errors} file(s) without header`); process.exit(1) }
console.log(`check-headers: ${files.length} .mjs files have // language: header`)
