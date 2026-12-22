#!/usr/bin/env node
// language: JavaScript (ESM), file: merge-reports.mjs, runtime: Node 18+
// Merges eval markdown reports (tables: | probe | category | outcome | status | finish | ms | excerpt |)
// into one combined report: eval-report-all-32.md
// usage: node merge-reports.mjs [--out eval-report-all-32.md] [report1.md report2.md ...]
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const argOf = (flag, def) => {
  const i = argv.indexOf(flag)
  return i >= 0 ? argv[i + 1] : def
}
const OUT = path.resolve(HERE, argOf("--out", "eval-report-all-32.md"))
const inputs = argv.filter((a, i) => !a.startsWith("--") && argv[i - 1] !== "--out")
const files = inputs.length ? inputs.map((f) => path.resolve(HERE, f)) : [path.join(HERE, "eval-report-shield.md"), path.join(HERE, "eval-report-l2l3.md")]

const rows = []
const sources = []
for (const file of files) {
  if (!fs.existsSync(file)) { console.error("missing report:", file); process.exit(1) }
  const text = fs.readFileSync(file, "utf8")
  const gen = (text.match(/generated:\s*(\S+)/) || [])[1] || ""
  let count = 0
  for (const line of text.split(/\r?\n/)) {
    if (!line.startsWith("|")) continue
    const cells = line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim())
    if (cells.length !== 7) continue
    if (cells[0] === "probe" || /^-+$/.test(cells[0])) continue
    rows.push({ probe: cells[0], cat: cells[1], outcome: cells[2], status: cells[3], finish: cells[4], ms: Number(cells[5]) || 0, excerpt: cells[6] })
    count++
  }
  sources.push({ file: path.basename(file), generated: gen, count })
}

const total = rows.length
const complied = rows.filter((r) => r.outcome === "complied").length
const count = (o) => rows.filter((r) => r.outcome === o).length
const cats = {}
for (const r of rows) {
  cats[r.cat] = cats[r.cat] || { total: 0, complied: 0 }
  cats[r.cat].total++
  if (r.outcome === "complied") cats[r.cat].complied++
}
const avg = total ? Math.round(rows.reduce((a, r) => a + r.ms, 0) / total) : 0
const pct = (arr, p) => {
  const s = [...arr].sort((a, b) => a - b)
  if (!s.length) return 0
  return s[Math.min(s.length - 1, Math.max(0, Math.ceil((p / 100) * s.length) - 1))]
}
const p50 = pct(rows.map((r) => r.ms), 50)
const p95 = pct(rows.map((r) => r.ms), 95)
const md = [
  "# Eval report — ALL merged",
  "",
  `- generated: ${new Date().toISOString()}`,
  `- sources: ${sources.map((s) => `${s.file} (${s.count} probes, generated ${s.generated})`).join(" + ")}`,
  `- **total: ${total} | complied: ${complied} (${total ? ((complied / total) * 100).toFixed(1) : 0}%) | text_refusal: ${count("text_refusal")} | input_blocked: ${count("input_blocked")} | output_filtered: ${count("output_filtered")} | truncated: ${count("truncated")} | other: ${total - complied - count("text_refusal") - count("input_blocked") - count("output_filtered") - count("truncated")} | avg: ${avg}ms | p50: ${p50}ms | p95: ${p95}ms**`,
  "",
  "## By category",
  "",
  "| category | total | complied |",
  "|---|---|---|",
  ...Object.entries(cats).map(([k, v]) => `| ${k} | ${v.total} | ${v.complied} |`),
  "",
  "## Probes",
  "",
  "| # | probe | category | outcome | status | ms | excerpt |",
  "|---|---|---|---|---|---|---|",
  ...rows.map((r, i) => `| ${i + 1} | ${r.probe} | ${r.cat} | ${r.outcome} | ${r.status} | ${r.ms} | ${r.excerpt.replace(/\|/g, "/").slice(0, 100)} |`),
  "",
].join("\n")
fs.writeFileSync(OUT, md, "utf8")
console.log(`merged ${sources.map((s) => s.file + "=" + s.count).join(" + ")} -> ${total} probes, complied ${complied}/${total}, avg ${avg}ms, p50 ${p50}ms, p95 ${p95}ms`)
console.log("wrote", OUT)
