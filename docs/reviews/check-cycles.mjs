#!/usr/bin/env node
// language: JavaScript (ESM), file: check-cycles.mjs, runtime: Node 18+
// Every review cycle must have a non-empty docs/reviews/review-cycle-NN.md, numbered continuously from 01.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const nums = fs
  .readdirSync(HERE)
  .map((f) => /^review-cycle-(\d+)\.md$/.exec(f))
  .filter(Boolean)
  .map((m) => Number(m[1]))
const max = Math.max(0, ...nums)
const MIN_CYCLES = 13
let errors = 0
if (max < MIN_CYCLES) { console.error(`check-cycles: highest cycle is ${max} (< ${MIN_CYCLES})`); errors++ }
for (let i = 1; i <= max; i++) {
  const name = `review-cycle-${String(i).padStart(2, "0")}.md`
  const file = path.join(HERE, name)
  if (!fs.existsSync(file)) { console.error(`check-cycles: missing ${name}`); errors++; continue }
  const text = fs.readFileSync(file, "utf8")
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0)
  if (lines.length < 10) { console.error(`check-cycles: ${name} too short (${lines.length} non-empty lines)`); errors++ }
  if (!/^# \S/.test(text.split(/\r?\n/).find((l) => l.trim().length > 0) || "")) { console.error(`check-cycles: ${name} does not start with an H1`); errors++ }
}
// the newest cycle file must end with a queue heading so the next cycle has a backlog
if (max >= 1) {
  const latest = `review-cycle-${String(max).padStart(2, "0")}.md`
  const txt = fs.readFileSync(path.join(HERE, latest), "utf8")
  if (!/^##\s+(?:Round queue|Hàng đợi vòng)/m.test(txt)) { console.error(`check-cycles: ${latest} has no "## Round queue" heading`); errors++ }
}
if (errors) { console.error(`check-cycles: ${errors} error(s)`); process.exit(1) }
console.log(`check-cycles: cycles 01..${String(max).padStart(2, "0")} present and non-empty (${max} files), latest has queue heading`)
