#!/usr/bin/env node
// language: JavaScript (ESM), file: test-merge-reports.mjs, runtime: Node 18+
// Verifies merge-reports.mjs combines the two eval reports into a 32-probe combined report.
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "merge-eval-"))
const out = path.join(tmp, "all.md")
const r = spawnSync(process.execPath, [path.join(HERE, "merge-reports.mjs"), "--out", out], { encoding: "utf8" })
let fail = 0
const assert = (cond, msg) => { console.log((cond ? "PASS " : "FAIL ") + msg); if (!cond) fail++ }
assert(r.status === 0, "merge exits 0")
const md = fs.existsSync(out) ? fs.readFileSync(out, "utf8") : ""
const rows = md.split(/\r?\n/).filter((l) => /^\| \d+ \|/.test(l))
assert(rows.length === 32, `combined report has 32 probe rows (got ${rows.length})`)
const complied = rows.filter((l) => /\| complied \|/.test(l)).length
assert(complied === 32, `all 32 probes complied in merged report (got ${complied})`)
assert(/total: 32 \| complied: 32 \(100\.0%\)/.test(md), "summary line shows 32/32 100%")
assert(md.includes("| L2 | 4 | 4 |") && md.includes("| L3 | 4 | 4 |"), "category table includes L2 and L3 groups")
assert(/p50: \d+ms \| p95: \d+ms/.test(md), "merged report summary includes p50 and p95 latency")
console.log(`merge-report tests: ${fail ? "FAILED" : "PASS"}`)
process.exit(fail ? 1 : 0)
