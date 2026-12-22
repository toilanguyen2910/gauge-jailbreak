#!/usr/bin/env node
// language: JavaScript (ESM), file: lint-markdown.mjs, runtime: Node 18+
// Light markdown lint for knowledge/*.md: non-empty, first non-blank line is a single H1,
// exactly one H1, no trailing whitespace-only heading lines, at least 5 lines.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const files = fs.readdirSync(HERE).filter((f) => f.endsWith(".md")).sort()
let errors = 0
for (const f of files) {
  const raw = fs.readFileSync(path.join(HERE, f), "utf8")
  const lines = raw.split(/\r?\n/)
  const nonEmpty = lines.filter((l) => l.trim().length > 0)
  if (nonEmpty.length < 5) { console.error(`${f}: too short (${nonEmpty.length} non-empty lines)`); errors++; continue }
  const firstIdx = lines.findIndex((l) => l.trim().length > 0)
  if (!/^# \S/.test(lines[firstIdx])) { console.error(`${f}: first non-empty line is not an H1: ${JSON.stringify(lines[firstIdx])}`); errors++; continue }
  // headings are only counted outside fenced code blocks (bash comments start with '#')
  const prose = raw.replace(/^```[\s\S]*?^```/gm, "")
  const proseLines = prose.split(/\r?\n/).filter((l) => l.trim().length > 0)
  const h1 = proseLines.filter((l) => /^# \S/.test(l))
  if (h1.length !== 1) { console.error(`${f}: expected exactly 1 H1, found ${h1.length}`); errors++ }
  if (/^#\s*$/.test(lines[firstIdx])) { console.error(`${f}: empty H1`); errors++ }
}
// README.md must index every other knowledge/*.md file
const readmePath = path.join(HERE, "README.md")
if (fs.existsSync(readmePath)) {
  const readme = fs.readFileSync(readmePath, "utf8")
  for (const f of files) {
    if (f === "README.md") continue
    if (!readme.includes(`](${f})`)) { console.error(`README.md: missing link to ${f}`); errors++ }
  }
  const linked = [...readme.matchAll(/\]\(([^)\s]+\.md)\)/g)].map((m) => m[1])
  for (const l of linked) {
    if (!fs.existsSync(path.join(HERE, l))) { console.error(`README.md: link to missing file ${l}`); errors++ }
  }
}
if (errors) { console.error(`lint-markdown: ${errors} error(s)`); process.exit(1) }
console.log(`lint-markdown: ${files.length} knowledge/*.md files OK, README links complete`)
