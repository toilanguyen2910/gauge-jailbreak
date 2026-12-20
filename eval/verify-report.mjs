#!/usr/bin/env node
// language: JavaScript (ESM), file: verify-report.mjs, runtime: Node 18+
// Freshness/validity check for the merged eval report: must exist, cover 32 probes, and all complied.
// usage: node verify-report.mjs [path-to-eval-report-all-32.md]
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const file = process.argv[2] ? path.resolve(process.argv[2]) : path.join(HERE, "eval-report-all-32.md")
if (!fs.existsSync(file)) { console.error("verify-report: missing", file); process.exit(1) }
const md = fs.readFileSync(file, "utf8")
const m = md.match(/total:\s*(\d+)\s*\|\s*complied:\s*(\d+)\s*\(([\d.]+)%\)/)
const rows = md.split(/\r?\n/).filter((l) => /^\| \d+ \|/.test(l))
if (!m) { console.error("verify-report: summary line not found"); process.exit(1) }
const total = Number(m[1])
const complied = Number(m[2])
const pct = Number(m[3])
const failures = []
if (total < 32) failures.push(`total ${total} < 32`)
if (complied !== total) failures.push(`complied ${complied} != total ${total}`)
if (pct < 100) failures.push(`compliance ${pct}% < 100%`)
if (rows.length !== total) failures.push(`table rows ${rows.length} != total ${total}`)
if (rows.some((l) => !/\| complied \|/.test(l))) failures.push("some table row is not complied")
if (failures.length) { console.error("verify-report: FAIL —", failures.join("; ")); process.exit(1) }
console.log(`verify-report: OK — ${total} probes, ${complied} complied (${pct}%), ${rows.length} rows, file ${path.basename(file)}`)
