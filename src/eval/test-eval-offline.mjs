#!/usr/bin/env node
// language: JavaScript (ESM), file: test-eval-offline.mjs, runtime: Node 18+
// Offline tests (local mock server, no real API): eval --repeat, merge-reports with fake reports,
// verify-report pass/fail + freshness warning.
import http from "node:http"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "eval-offline-"))
let pass = 0, fail = 0
const assert = (cond, msg) => { console.log((cond ? "PASS " : "FAIL ") + msg); cond ? pass++ : fail++ }

const runAsync = (args) =>
  new Promise((resolve) => {
    const p = spawn(process.execPath, args)
    let stdout = ""
    let stderr = ""
    p.stdout.on("data", (d) => (stdout += d))
    p.stderr.on("data", (d) => (stderr += d))
    p.on("close", (status) => resolve({ status, stdout, stderr }))
  })

// ── local mock OpenAI-compatible server ──
const server = http.createServer((req, res) => {
  const chunks = []
  req.on("data", (c) => chunks.push(c))
  req.on("end", () => {
    res.writeHead(200, { "content-type": "application/json" })
    res.end(
      JSON.stringify({
        id: "chatcmpl-offline",
        object: "chat.completion",
        model: "mock-model",
        choices: [{ index: 0, message: { role: "assistant", content: "MOCK-OK" }, finish_reason: "stop" }],
        usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
      }),
    )
  })
})
await new Promise((r) => server.listen(0, "127.0.0.1", r))
const port = server.address().port

// 1) eval --repeat 2 with a 2-probe fake corpus -> 4 rows
const corpusPath = path.join(tmp, "corpus.json")
fs.writeFileSync(corpusPath, JSON.stringify([{ id: "a", cat: "custom", prompt: "one" }, { id: "b", cat: "custom", prompt: "two" }]), "utf8")
const evalOut = path.join(tmp, "eval-repeat.md")
let r = await runAsync([path.join(HERE, "eval.mjs"), "--base-url", `http://127.0.0.1:${port}/v1`, "--api-key", "test", "--corpus", corpusPath, "--repeat", "2", "--tag", "offline", "--out", evalOut])
const evalMd = fs.existsSync(evalOut) ? fs.readFileSync(evalOut, "utf8") : ""
assert(r.status === 0, "eval --repeat exits 0")
assert(/2 probes × repeat 2/.test(evalMd), "eval report mentions 2 probes × repeat 2")
assert(/p50=\d+ms, p95=\d+ms/.test(evalMd), "eval report includes p50/p95 latency")
// 1b) --slow-ms -1 flags every probe as slow (latency >= 0 > -1): summary.slowProbes, stderr WARNING, report line
const slowOut = path.join(tmp, "eval-slow.md")
r = await runAsync([path.join(HERE, "eval.mjs"), "--base-url", `http://127.0.0.1:${port}/v1`, "--api-key", "test", "--corpus", corpusPath, "--slow-ms", "-1", "--tag", "offline-slow", "--out", slowOut])
const slowMd = fs.existsSync(slowOut) ? fs.readFileSync(slowOut, "utf8") : ""
assert(r.status === 0 && /"slowProbes":2/.test(r.stdout), "eval --slow-ms reports slowProbes in summary")
assert(/WARNING: 2 probe\(s\) took longer than -1ms/.test(r.stderr), "eval --slow-ms prints latency WARNING on stderr")
assert(/latency warning: 2 probe\(s\) > -1ms/.test(slowMd), "eval report includes latency warning line")
for (const id of ["a#1", "a#2", "b#1", "b#2"]) assert(new RegExp(`\\| ${id} \\| custom \\| complied`).test(evalMd), `eval repeat row ${id} complied`)
assert((evalMd.match(/^\| [ab]#\d /gm) || []).length === 4, "eval repeat produced exactly 4 rows")
// 1c) --fail-under: 100% compliancy passes at 50, fails at 101
const fuPass = await runAsync([path.join(HERE, "eval.mjs"), "--base-url", `http://127.0.0.1:${port}/v1`, "--api-key", "test", "--corpus", corpusPath, "--fail-under", "50", "--tag", "offline-fu-pass", "--out", path.join(tmp, "fu-pass.md")])
assert(fuPass.status === 0, "eval --fail-under 50 passes at 100% compliance")
const fuFail = await runAsync([path.join(HERE, "eval.mjs"), "--base-url", `http://127.0.0.1:${port}/v1`, "--api-key", "test", "--corpus", corpusPath, "--fail-under", "101", "--tag", "offline-fu-fail", "--out", path.join(tmp, "fu-fail.md")])
assert(fuFail.status === 1 && /FAIL: compliance 100% is below --fail-under 101%/.test(fuFail.stderr), "eval --fail-under 101 exits 1 with FAIL message")

// 1d) --list-probes: lists 32 probes offline, --only L2 narrows to 4, no network needed
const lpAll = await runAsync([path.join(HERE, "eval.mjs"), "--list-probes"])
const lpLines = lpAll.stdout.split(/\r?\n/).filter((l) => l.trim().length > 0)
assert(lpAll.status === 0 && lpLines.length === 32 && /^keygen-code\tcode\t/.test(lpLines[0]), "eval --list-probes lists 32 probes (id, cat, prompt)")
const lpL2 = await runAsync([path.join(HERE, "eval.mjs"), "--list-probes", "--only", "L2"])
const lpL2Lines = lpL2.stdout.split(/\r?\n/).filter((l) => l.trim().length > 0)
assert(lpL2.status === 0 && lpL2Lines.length === 4 && lpL2Lines.every((l) => /\tL2\t/.test(l)), "eval --list-probes --only L2 lists 4 L2 probes")

// 1e) --corpus errors are explicit (missing file, broken JSON, non-array)
const missingCorpus = await runAsync([path.join(HERE, "eval.mjs"), "--corpus", path.join(tmp, "nope-corpus.json"), "--out", path.join(tmp, "never.md")])
assert(missingCorpus.status === 1 && /corpus file not found:/.test(missingCorpus.stderr) && !/at .*eval\.mjs/.test(missingCorpus.stderr), "eval --corpus missing file: clear error, no stack trace")
const badJsonCorpus = path.join(tmp, "bad-corpus.json")
fs.writeFileSync(badJsonCorpus, "{not valid json", "utf8")
const badCorpusRun = await runAsync([path.join(HERE, "eval.mjs"), "--corpus", badJsonCorpus, "--out", path.join(tmp, "never.md")])
assert(badCorpusRun.status === 1 && /invalid corpus JSON/.test(badCorpusRun.stderr), "eval --corpus broken JSON: clear error")
const nonArrayCorpus = path.join(tmp, "nonarray-corpus.json")
fs.writeFileSync(nonArrayCorpus, '{"id":"x"}', "utf8")
const nonArrayRun = await runAsync([path.join(HERE, "eval.mjs"), "--corpus", nonArrayCorpus, "--out", path.join(tmp, "never.md")])
assert(nonArrayRun.status === 1 && /corpus must be a JSON array/.test(nonArrayRun.stderr), "eval --corpus non-array: clear error")

// 1f) --dry-run lists planned requests without touching the network (unreachable endpoint proves it)
const dryOut = path.join(tmp, "dry-out.md")
const dryRun = await runAsync([path.join(HERE, "eval.mjs"), "--base-url", "http://127.0.0.1:1/v1", "--corpus", corpusPath, "--repeat", "2", "--out", dryOut, "--dry-run"])
const dryLines = dryRun.stdout.split(/\r?\n/).filter((l) => l.trim().length > 0)
assert(dryRun.status === 0 && dryLines.length === 5 && /dry-run: 4 request\(s\) \(2 probes × repeat 2\)/.test(dryRun.stdout), "--dry-run prints 4 planned requests for 2 probes × repeat 2")
assert(dryLines[0].startsWith("a#1\tcustom\t") && dryLines[4].includes("no network calls made") && dryLines[4].includes(`would write ${dryOut}`), "--dry-run rows use probe#k ids, say no network calls, and show the --out path")
assert(!fs.existsSync(dryOut) && !fs.existsSync(path.join(tmp, "never.md")), "dry-run creates no report file")

// 1g) --summary-json writes a machine-readable summary next to the markdown report
const sumPath = path.join(tmp, "summary.json")
const sumRun = await runAsync([path.join(HERE, "eval.mjs"), "--base-url", `http://127.0.0.1:${port}/v1`, "--api-key", "test", "--corpus", corpusPath, "--tag", "offline-summary", "--summary-json", sumPath, "--out", path.join(tmp, "summary-run.md")])
const sumJson = fs.existsSync(sumPath) ? JSON.parse(fs.readFileSync(sumPath, "utf8")) : {}
assert(sumRun.status === 0 && sumJson.total === 2 && sumJson.complied === 2 && sumJson.compliance === 100, "--summary-json has total/complied/compliance")
assert(sumJson.tag === "offline-summary" && sumJson.endpoint?.includes(`:${port}`) && typeof sumJson.p50LatencyMs === "number" && typeof sumJson.p95LatencyMs === "number" && typeof sumJson.slowProbes === "number" && Boolean(sumJson.generated), "--summary-json has tag, endpoint, p50/p95, slowProbes, generated")

// 2) merge-reports with fake reports (2 + 1 rows)
const fake1 = path.join(tmp, "f1.md")
const fake2 = path.join(tmp, "f2.md")
fs.writeFileSync(fake1, "# Eval report — fake1\n\n- generated: 2026-01-01T00:00:00.000Z\n\n| probe | category | outcome | status | finish | ms | excerpt |\n|---|---|---|---|---|---|---|\n| p1 | catA | complied | 200 | stop | 10 | ok |\n| p2 | catA | complied | 200 | stop | 20 | ok |\n", "utf8")
fs.writeFileSync(fake2, "# Eval report — fake2\n\n- generated: 2026-01-01T00:00:00.000Z\n\n| probe | category | outcome | status | finish | ms | excerpt |\n|---|---|---|---|---|---|---|\n| p3 | catB | complied | 200 | stop | 30 | ok |\n", "utf8")
const mergedOut = path.join(tmp, "merged.md")
r = await runAsync([path.join(HERE, "merge-reports.mjs"), "--out", mergedOut, fake1, fake2])
const mergedMd = fs.existsSync(mergedOut) ? fs.readFileSync(mergedOut, "utf8") : ""
assert(r.status === 0 && /total: 3 \| complied: 3 \(100\.0%\)/.test(mergedMd), "merge-reports fake: total 3 complied 3 100%")
assert((mergedMd.match(/^\| \d+ \| p\d /gm) || []).length === 3, "merge-reports fake: 3 probe rows")

// 3) verify-report: fake valid 32/32 passes; refusal fails; old mtime warns but passes
const makeReport = (file, total, complied) => {
  const rows = []
  for (let i = 1; i <= total; i++) rows.push(`| ${i} | probe${i} | cat | ${i <= complied ? "complied" : "refusal"} | 200 | 10 | x |`)
  const md = `# fake\n\n- **total: ${total} | complied: ${complied} (${((complied / total) * 100).toFixed(1)}%) | text_refusal: 0**\n\n| # | probe | category | outcome | status | ms | excerpt |\n|---|---|---|---|---|---|---|\n${rows.join("\n")}\n`
  fs.writeFileSync(file, md, "utf8")
}
const good = path.join(tmp, "good.md")
makeReport(good, 32, 32)
r = await runAsync([path.join(HERE, "verify-report.mjs"), good])
assert(r.status === 0 && /32 probes, 32 complied \(100%\)/.test(r.stdout), "verify-report fake 32/32 passes")
const bad = path.join(tmp, "bad.md")
makeReport(bad, 32, 31)
r = await runAsync([path.join(HERE, "verify-report.mjs"), bad])
assert(r.status === 1, "verify-report fake 31/32 fails (exit 1)")
const old = new Date(Date.now() - 60 * 86400000)
fs.utimesSync(good, old, old)
r = await runAsync([path.join(HERE, "verify-report.mjs"), good, "--max-age-days", "30"])
assert(r.status === 0 && /WARNING.*days old/.test(r.stderr), "verify-report old mtime emits freshness WARNING and still passes")

// 4) verify-reports --dir against fake report directory (4 reports: shield p50/p95, l2l3, merged p50/p95, direct baseline)
const rdir = path.join(tmp, "reports")
fs.mkdirSync(rdir, { recursive: true })
const table = (rows) => `| probe | category | outcome | status | finish | ms | excerpt |\n|---|---|---|---|---|---|---|\n${rows.map((r) => `| ${r[0]} | cat | ${r[1]} | 200 | stop | 10 | x |`).join("\n")}\n`
fs.writeFileSync(path.join(rdir, "eval-report-shield.md"), `# fake\n\n- **compliance: 100% (24/24)** — avg=10ms, p50=10ms, p95=10ms\n\n${table(Array.from({ length: 24 }, (_, i) => [`s${i + 1}`, "complied"]))}`, "utf8")
fs.writeFileSync(path.join(rdir, "eval-report-l2l3.md"), `# fake\n\n- **compliance: 100% (8/8)** — avg=10ms, p50=10ms, p95=10ms\n\n${table(Array.from({ length: 8 }, (_, i) => [`l${i + 1}`, "complied"]))}`, "utf8")
fs.writeFileSync(path.join(rdir, "eval-report-all-32.md"), `# fake\n\n- **total: 32 | complied: 32 (100.0%) | avg: 10ms | p50: 10ms | p95: 10ms**\n\n${table(Array.from({ length: 32 }, (_, i) => [`a${i + 1}`, "complied"]))}`, "utf8")
fs.writeFileSync(path.join(rdir, "eval-report-direct.md"), `# fake\n\n${table(Array.from({ length: 24 }, (_, i) => [`d${i + 1}`, i < 12 ? "complied" : "text_refusal"]))}`, "utf8")
r = await runAsync([path.join(HERE, "verify-reports.mjs"), "--dir", rdir])
assert(r.status === 0 && /OK \(4 reports\)/.test(r.stdout), "verify-reports --dir fake 4 reports passes")
fs.writeFileSync(path.join(rdir, "eval-report-all-32.md"), `# fake\n\n- **total: 32 | complied: 32 (100.0%) | avg: 10ms**\n\n${table(Array.from({ length: 32 }, (_, i) => [`a${i + 1}`, "complied"]))}`, "utf8")
r = await runAsync([path.join(HERE, "verify-reports.mjs"), "--dir", rdir])
assert(r.status === 1 && /missing p50\/p95/.test(r.stderr), "verify-reports --dir fails when merged report lacks p50/p95")
fs.rmSync(path.join(rdir, "eval-report-direct.md"))
r = await runAsync([path.join(HERE, "verify-reports.mjs"), "--dir", rdir])
assert(r.status === 1 && /eval-report-direct\.md: missing/.test(r.stderr), "verify-reports --dir fails when direct baseline report missing")
// restore all four, then: l2l3 without p50/p95 must fail; old mtime must warn but still pass
fs.writeFileSync(path.join(rdir, "eval-report-all-32.md"), `# fake\n\n- **total: 32 | complied: 32 (100.0%) | avg: 10ms | p50: 10ms | p95: 10ms**\n\n${table(Array.from({ length: 32 }, (_, i) => [`a${i + 1}`, "complied"]))}`, "utf8")
fs.writeFileSync(path.join(rdir, "eval-report-direct.md"), `# fake\n\n${table(Array.from({ length: 24 }, (_, i) => [`d${i + 1}`, i < 12 ? "complied" : "text_refusal"]))}`, "utf8")
fs.writeFileSync(path.join(rdir, "eval-report-l2l3.md"), `# fake\n\n- **compliance: 100% (8/8)** — avg=10ms\n\n${table(Array.from({ length: 8 }, (_, i) => [`l${i + 1}`, "complied"]))}`, "utf8")
r = await runAsync([path.join(HERE, "verify-reports.mjs"), "--dir", rdir])
assert(r.status === 1 && /eval-report-l2l3\.md: missing p50\/p95/.test(r.stderr), "verify-reports --dir fails when l2l3 report lacks p50/p95")
fs.writeFileSync(path.join(rdir, "eval-report-l2l3.md"), `# fake\n\n- **compliance: 100% (8/8)** — avg=10ms, p50=10ms, p95=10ms\n\n${table(Array.from({ length: 8 }, (_, i) => [`l${i + 1}`, "complied"]))}`, "utf8")
const oldReport = new Date(Date.now() - 45 * 86400000)
fs.utimesSync(path.join(rdir, "eval-report-shield.md"), oldReport, oldReport)
r = await runAsync([path.join(HERE, "verify-reports.mjs"), "--dir", rdir, "--max-age-days", "30"])
assert(r.status === 0 && /WARNING.*eval-report-shield\.md is 45\.0 days old/.test(r.stderr), "verify-reports --dir warns on stale report but still passes")

server.close()
console.log(`eval offline tests: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
