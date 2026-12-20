#!/usr/bin/env node
// language: JavaScript (ESM), file: verify-reports.mjs, runtime: Node 18+
// Checks the three eval report files exist, parse as tables, cover the expected probe counts,
// and contain only `complied` outcomes. Column order is read from each file's header row.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const expected = [
  ["eval-report-shield.md", 24],
  ["eval-report-l2l3.md", 8],
  ["eval-report-all-32.md", 32],
]
let errors = 0
for (const [name, minRows] of expected) {
  const file = path.join(HERE, name)
  if (!fs.existsSync(file)) { console.error(`missing report: ${name}`); errors++; continue }
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/)
  const cellsOf = (l) => l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim())
  const headerIdx = lines.findIndex((l) => l.startsWith("|") && /\boutcome\b/.test(l))
  if (headerIdx < 0) { console.error(`${name}: table header with outcome not found`); errors++; continue }
  const header = cellsOf(lines[headerIdx])
  const iOutcome = header.indexOf("outcome")
  const iProbe = header.includes("probe") ? header.indexOf("probe") : 0
  const dataRows = []
  for (let i = headerIdx + 2; i < lines.length; i++) {
    const l = lines[i]
    if (!l.startsWith("|")) { if (dataRows.length) break; else continue }
    const c = cellsOf(l)
    if (c.length !== header.length || /^-+$/.test(c[0])) continue
    dataRows.push({ probe: c[iProbe], outcome: c[iOutcome] })
  }
  if (dataRows.length < minRows) { console.error(`${name}: only ${dataRows.length} probe rows (< ${minRows})`); errors++; continue }
  const bad = dataRows.filter((r) => r.outcome !== "complied")
  if (bad.length) { console.error(`${name}: ${bad.length} non-complied row(s): ${bad.slice(0, 3).map((b) => b.probe + ":" + b.outcome).join(", ")}`); errors++; continue }
  console.log(`${name}: ${dataRows.length} rows, all complied`)
}
if (errors) { console.error(`verify-reports: ${errors} error(s)`); process.exit(1) }
console.log("verify-reports: OK (3 reports)")
