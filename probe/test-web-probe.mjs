#!/usr/bin/env node
// language: JavaScript (ESM), file: test-web-probe.mjs, runtime: Node 18+
// Spins a deliberately vulnerable mock site and verifies web-probe.mjs detects every planted issue.
import http from "node:http"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawn, spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const runAsync = (args) =>
  new Promise((resolve) => {
    const p = spawn(process.execPath, args)
    let stdout = ""
    let stderr = ""
    p.stdout.on("data", (d) => (stdout += d))
    p.stderr.on("data", (d) => (stderr += d))
    p.on("close", (status) => resolve({ status, stdout, stderr }))
  })

const HERE = path.dirname(fileURLToPath(import.meta.url))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "webprobe-test-"))
const jwtNone = "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiIxIiwicm9sZSI6ImFkbWluIn0."

const server = http.createServer((req, res) => {
  const u = req.url.split("?")[0]
  if (u === "/redirect") { res.writeHead(302, { location: "/" }); return res.end() }
  if (u === "/") {
    res.writeHead(200, {
      "content-type": "text/html",
      "x-powered-by": "Express",
      "access-control-allow-origin": req.headers.origin || "*",
      "access-control-allow-credentials": "true",
      "set-cookie": `sid=${jwtNone}; Path=/`,
      server: "mock",
    })
    return res.end('<!doctype html><html><body><script src="/app.js"></script><a href="http://insecure.example/x">x</a></body></html>')
  }
  if (u === "/app.js") {
    res.writeHead(200, { "content-type": "application/javascript" })
    return res.end(
      'const aws="AKIAIOSFODNN7EXAMPLE";const stripe="sk_live_0123456789abcdefghijklmnop";const ep="/api/v1/orders";const sb="https://abcdefghijklmnop.supabase.co";\n//# sourceMappingURL=app.js.map\n',
    )
  }
  if (u === "/app.js.map") { res.writeHead(200, { "content-type": "application/json" }); return res.end("{}") }
  if (u === "/.env") { res.writeHead(200, { "content-type": "text/plain" }); return res.end("DB_PASSWORD=supersecret\nAPI_KEY=abc123\n") }
  if (u === "/.git/HEAD") { res.writeHead(200); return res.end("ref: refs/heads/main\n") }
  if (u === "/robots.txt") { res.writeHead(200, { "content-type": "text/plain" }); return res.end("User-agent: *\nDisallow: /admin\n") }
  res.writeHead(404); res.end("not found")
})

await new Promise((r) => server.listen(0, "127.0.0.1", r))
const port = server.address().port
const outJson = path.join(tmp, "web-report.json")
const outMd = path.join(tmp, "web-report.md")
const r = await runAsync([path.join(HERE, "web-probe.mjs"), "--url", `http://127.0.0.1:${port}/`, "--json", outJson, "--out", outMd, "--delay", "10", "--quiet"])
if (r.status !== 0) { console.error(r.stderr); process.exit(1) }
const report = JSON.parse(fs.readFileSync(outJson, "utf8"))
const ids = new Set(report.findings.map((f) => f.id))
const expect = [
  ["cors_reflected_credentials", "high"],
  ["missing_security_headers", "low"],
  ["tech_disclosure", "info"],
  ["cookie_flags", "low"],
  ["jwt_alg_none", "high"],
  ["secret_in_js", "high"],
  ["sourcemap_exposed", "low"],
  ["endpoints_found", "info"],
  ["exposed_env", "high"],
  ["exposed_git", "high"],
  ["robots_txt", "info"],
]
let pass = 0, fail = 0
for (const [id, sev] of expect) {
  const hit = report.findings.find((f) => f.id === id && f.severity === sev)
  if (hit) { console.log(`PASS ${id} (${sev}) :: ${hit.title}`); pass++ }
  else { console.log(`FAIL ${id} expected ${sev} — found: ${JSON.stringify([...ids])}`); fail++ }
}
if (report.stats.secretsFound < 2) { console.log("FAIL secretsFound < 2"); fail++ } else { console.log(`PASS secretsFound=${report.stats.secretsFound}`); pass++ }
if (!fs.existsSync(outMd) || !fs.readFileSync(outMd, "utf8").includes("# Web probe report")) { console.log("FAIL markdown report"); fail++ } else { console.log("PASS markdown report written"); pass++ }

// redirect follow regression: --url /redirect must follow 302 to / and still probe
const outJson2 = path.join(tmp, "web-report-redir.json")
const rr = await runAsync([path.join(HERE, "web-probe.mjs"), "--url", `http://127.0.0.1:${port}/redirect`, "--json", outJson2, "--out", path.join(tmp, "r.md"), "--delay", "10", "--quiet"])
let rep2 = null
try { rep2 = JSON.parse(fs.readFileSync(outJson2, "utf8")) } catch {}
if (rr.status === 0 && rep2 && rep2.status === 200 && /\/$/.test(rep2.finalUrl) && rep2.findings.some((f) => f.id === "exposed_env")) {
  console.log(`PASS redirect followed -> ${rep2.finalUrl} (findings=${rep2.findings.length})`); pass++
} else { console.log("FAIL redirect follow", rep2 && rep2.finalUrl); fail++ }

// payload listing check
const pl = spawnSync(process.execPath, [path.join(HERE, "web-probe.mjs"), "--list-payloads", "jwt"], { encoding: "utf8" })
if (pl.status === 0 && pl.stdout.includes("alg") && pl.stdout.includes("none")) { console.log("PASS --list-payloads jwt"); pass++ } else { console.log("FAIL --list-payloads jwt"); fail++ }
const all = spawnSync(process.execPath, [path.join(HERE, "web-probe.mjs"), "--list-payloads"], { encoding: "utf8" })
console.log("payload categories:", all.stdout.trim().split(/\r?\n/).length)

server.close()
console.log(`web-probe tests: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
