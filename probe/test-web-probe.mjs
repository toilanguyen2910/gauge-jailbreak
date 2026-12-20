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
let rateLimitOnce = false
let rateLimited = 0
let seenUA = ""
let seenHeaders = {}

const server = http.createServer((req, res) => {
  seenUA = req.headers["user-agent"] || ""
  seenHeaders = req.headers
  const u = req.url.split("?")[0]
  if (u === "/redirect") { res.writeHead(302, { location: "/" }); return res.end() }
  if (u === "/r1") { res.writeHead(302, { location: "/r2" }); return res.end() }
  if (u === "/r2") { res.writeHead(302, { location: "/" }); return res.end() }
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "access-control-allow-origin": req.headers.origin || "*",
      "access-control-allow-credentials": "true",
      "access-control-allow-methods": "GET, POST, PUT, DELETE, OPTIONS",
      "access-control-allow-headers": "authorization, content-type",
      allow: "GET, POST, PUT, DELETE, OPTIONS",
    })
    return res.end()
  }
  if (u === "/") {
    res.setHeader("set-cookie", [`sid=${jwtNone}; Path=/`, "prefs=1; Path=/; SameSite=None"])
    res.writeHead(200, {
      "content-type": "text/html",
      "x-powered-by": "Express",
      "access-control-allow-origin": req.headers.origin || "*",
      "access-control-allow-credentials": "true",
      "x-frame-options": "ALLOWALL",
      "content-security-policy": "default-src * 'unsafe-inline'",
      server: "Apache/2.2.15 (CentOS)",
    })
    return res.end('<!doctype html><html><body><script src="/app.js"></script><a href="http://insecure.example/x">x</a></body></html>')
  }
  if (u === "/.git/config") { res.writeHead(200); return res.end("[core]\n\trepositoryformatversion = 0\n[remote \"origin\"]\n\turl = https://github.com/x/y.git\n") }
  if (u === "/package.json") { res.writeHead(200, { "content-type": "application/json" }); return res.end('{"name":"mock","dependencies":{"express":"4.18.0"}}') }
  if (u === "/.well-known/security.txt") { res.writeHead(200); return res.end("Contact: mailto:sec@example.com\nExpires: 2020-01-01T00:00:00.000Z\nPolicy: https://example.com/policy\n") }
  if (u === "/openapi.json") { res.writeHead(200, { "content-type": "application/json" }); return res.end('{"openapi":"3.0.0","info":{"title":"mock"},"paths":{}}') }
  if (u === "/.well-known/openid-configuration") { res.writeHead(200, { "content-type": "application/json" }); return res.end('{"issuer":"https://mock.example","authorization_endpoint":"https://mock.example/auth"}') }
  if (u === "/.well-known/jwks.json") { res.writeHead(200, { "content-type": "application/json" }); return res.end('{"keys":[{"kty":"RSA","kid":"k1","n":"abc","e":"AQAB"}]}') }
  if (u === "/.well-known/assetlinks.json") { res.writeHead(200, { "content-type": "application/json" }); return res.end('[{"relation":["delegate_permission/common.handle_all_urls"],"target":{"namespace":"android_app","package_name":"com.example.app"}}]') }
  if (u === "/.well-known/apple-app-site-association") { res.writeHead(200, { "content-type": "application/json" }); return res.end('{"applinks":{"apps":[],"details":[{"appID":"TEAM123.com.example.app","paths":["*"]}]}}') }
  if (u === "/.env.local") { res.writeHead(200, { "content-type": "text/plain" }); return res.end("DB_HOST=localhost\nAPI_SECRET=local-secret\n") }
  if (u === "/.env.production") { res.writeHead(200, { "content-type": "text/plain" }); return res.end("DB_PASSWORD=prod-secret\n") }
  if (u === "/api/swagger.json") { res.writeHead(200, { "content-type": "application/json" }); return res.end('{"swagger":"2.0","info":{"title":"mock api"},"paths":{}}') }
  if (u === "/.dockercfg") { res.writeHead(200, { "content-type": "application/json" }); return res.end('{"registry.example":{"auth":"dXNlcjpwYXNz"}}') }
  if (u === "/docker-compose.yml") { res.writeHead(200, { "content-type": "text/yaml" }); return res.end("services:\n  web:\n    image: nginx\n") }
  if (u === "/actuator/env") { res.writeHead(200, { "content-type": "application/json" }); return res.end('{"activeProfiles":["prod"],"propertySources":[{"name":"systemEnvironment","properties":{"DB_PASSWORD":{"value":"x"}}}]}') }
  if (u === "/actuator/health") { res.writeHead(200, { "content-type": "application/json" }); return res.end('{"status":"UP","components":{"db":{"status":"UP"}}}') }
  if (u === "/actuator/info") { res.writeHead(200, { "content-type": "application/json" }); return res.end('{"build":{"version":"1.2.3"},"git":{"commit":"abc123"}}') }
  if (u === "/actuator/mappings") { res.writeHead(200, { "content-type": "application/json" }); return res.end('{"contexts":{"application":{"mappings":{"dispatcherServlets":{"dispatcherServlet":[]}}}}}') }
  if (u === "/actuator/beans") { res.writeHead(200, { "content-type": "application/json" }); return res.end('{"beans":{"userController":{"type":"com.example.UserController"}}}') }
  if (u === "/trace") { res.writeHead(200, { "content-type": "application/json" }); return res.end('{"traces":[{"request":{"method":"GET","uri":"/admin"},"response":{"status":200}}]}') }
  if (u === "/env") { res.writeHead(200, { "content-type": "application/json" }); return res.end('{"activeProfiles":["prod"],"propertySources":[{"name":"systemEnvironment","properties":{"API_KEY":{"value":"x"}}}]}') }
  if (u === "/metrics") { res.writeHead(200, { "content-type": "text/plain" }); return res.end("# HELP http_requests_total Total HTTP requests\n# TYPE http_requests_total counter\nhttp_requests_total 42\n") }
  if (u === "/server-status") { res.writeHead(200, { "content-type": "text/html" }); return res.end("<html><head><title>Apache Status</title></head><body><h1>Apache Server Status for localhost</h1>Server Version: Apache/2.4.49</body></html>") }
  if (u === "/.DS_Store") { res.writeHead(200, { "content-type": "application/octet-stream" }); return res.end(Buffer.from([0, 0, 0, 1, 0x42, 0x75, 0x64, 0x31, 0, 0, 0, 0])) }
  if (u === "/.git/logs/HEAD") { res.writeHead(200, { "content-type": "text/plain" }); return res.end("0000000000000000000000000000000000000000 1111111111111111111111111111111111111111 dev <dev@mock.example> 1700000000 +0000\tcommit (initial)\n") }
  if (u === "/phpinfo.php") { res.writeHead(200, { "content-type": "text/html" }); return res.end("<html><body><h1>PHP Version 8.1.2</h1><table><tr><td>System</td><td>Linux</td></tr></table></body></html>") }
  if (u === "/.aws/credentials") { res.writeHead(200, { "content-type": "text/plain" }); return res.end("[default]\naws_access_key_id = AKIAIOSFODNN7EXAMPLE\naws_secret_access_key = wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY\n") }
  if (u === "/backup.zip") { res.writeHead(200, { "content-type": "application/zip" }); return res.end(Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00])) }
  if (u === "/config.json") { res.writeHead(200, { "content-type": "application/json" }); return res.end('{"database":"mysql://x","password":"hunter2","api_key":"sk-test"}') }
  if (u === "/.docker/config.json") { res.writeHead(200, { "content-type": "application/json" }); return res.end('{"auths":{"registry.example":{"auth":"dXNlcjpwYXNz"}}}') }
  if (u === "/web.config") { res.writeHead(200, { "content-type": "application/xml" }); return res.end('<configuration><connectionStrings><add name="db" connectionString="Server=x;Password=y"/></connectionStrings></configuration>') }
  if (u === "/appsettings.json") { res.writeHead(200, { "content-type": "application/json" }); return res.end('{"ConnectionStrings":{"Default":"Server=x;Password=y"},"ApiKey":"abc"}') }
  if (u === "/secret-admin") { res.writeHead(200, { "content-type": "text/plain" }); return res.end("admin panel debug=on\n") }
  if (u === "/.svn/entries") { res.writeHead(200); return res.end("10\n\ndir\n") }
  if (u === "/.svn/wc.db") { res.writeHead(200, { "content-type": "application/octet-stream" }); return res.end("SQLite format 3\u0000\u0010\u0000\u0001\u0001\u0000@  ") }
  if (u === "/.idea/workspace.xml") { res.writeHead(200, { "content-type": "application/xml" }); return res.end('<project version="4"><component name="ChangeListManager"><list default="true"/></component></project>') }
  if (u === "/.hg/requires") { res.writeHead(200); return res.end("dotencode\nfncache\nstore\n") }
  if (u === "/.well-known/change-password") { res.writeHead(302, { location: "/account/password" }); return res.end() }
  if (u === "/debug/status") { res.writeHead(200, { "content-type": "text/plain" }); return res.end("debug=on\nbuild=123\n") }
  if (u === "/app.js") {
    res.writeHead(200, { "content-type": "application/javascript" })
    return res.end(
      'const aws="AKIAIOSFODNN7EXAMPLE";const stripe="sk_live_0123456789abcdefghijklmnop";const ep="/api/v1/orders";const sb="https://abcdefghijklmnop.supabase.co";\n//# sourceMappingURL=app.js.map\n',
    )
  }
  if (u === "/app.js.map") { res.writeHead(200, { "content-type": "application/json" }); return res.end("{}") }
  if (u === "/.env") { res.writeHead(200, { "content-type": "text/plain" }); return res.end("DB_PASSWORD=supersecret\nAPI_KEY=abc123\n") }
  if (u === "/.git/HEAD") { res.writeHead(200); return res.end("ref: refs/heads/main\n") }
  if (u === "/robots.txt") {
    if (rateLimitOnce && rateLimited === 0) { rateLimited++; res.writeHead(429, { "retry-after": "0.1" }); return res.end("too many requests") }
    res.writeHead(200, { "content-type": "text/plain" })
    return res.end("User-agent: *\nDisallow: /admin\n")
  }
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
  ["exposed_git_config", "high"],
  ["exposed_svn", "high"],
  ["exposed_svn_wc", "high"],
  ["idea_workspace_exposed", "medium"],
  ["exposed_hg", "high"],
  ["exposed_package_json", "medium"],
  ["security_txt", "info"],
  ["security_txt_expired", "low"],
  ["old_server_version", "low"],
  ["version_cve_hint", "low"],
  ["change_password_endpoint", "info"],
  ["weak_xfo", "low"],
  ["weak_csp", "low"],
  ["cookie_samesite_none_insecure", "medium"],
  ["api_docs_exposed", "medium"],
  ["robots_txt", "info"],
  ["openid_config_exposed", "info"],
  ["jwks_exposed", "info"],
  ["assetlinks_exposed", "info"],
  ["apple_app_site_association", "info"],
  ["dockercfg_exposed", "critical"],
  ["docker_compose_exposed", "medium"],
  ["actuator_env_exposed", "high"],
  ["actuator_health_exposed", "info"],
  ["actuator_info_exposed", "info"],
  ["metrics_exposed", "medium"],
  ["actuator_mappings_exposed", "medium"],
  ["actuator_beans_exposed", "medium"],
  ["trace_exposed", "medium"],
  ["env_exposed", "high"],
  ["server_status_exposed", "medium"],
  ["ds_store_exposed", "low"],
  ["exposed_git_log", "high"],
  ["phpinfo_exposed", "high"],
  ["aws_credentials_exposed", "critical"],
  ["backup_archive_exposed", "medium"],
  ["config_json_exposed", "high"],
  ["docker_config_exposed", "high"],
  ["web_config_exposed", "high"],
  ["appsettings_exposed", "high"],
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

// active mode regression: OPTIONS preflight echo + risky methods
const outActive = path.join(tmp, "web-report-active.json")
const ra = await runAsync([path.join(HERE, "web-probe.mjs"), "--url", `http://127.0.0.1:${port}/`, "--active", "--json", outActive, "--out", path.join(tmp, "active.md"), "--delay", "10", "--quiet"])
let repA = null
try { repA = JSON.parse(fs.readFileSync(outActive, "utf8")) } catch {}
for (const [id, sev] of [["cors_preflight_credentials", "high"], ["risky_methods_allowed", "low"], ["http_methods", "info"]]) {
  const hit = repA && repA.findings.find((f) => f.id === id && f.severity === sev)
  if (ra.status === 0 && hit) { console.log(`PASS active: ${id} (${sev})`); pass++ }
  else { console.log(`FAIL active: ${id} (${sev})`); fail++ }
}

// --paths-only regression: exposed paths are still probed, header/CORS/cookie/JS analysis is skipped
const outPO = path.join(tmp, "web-report-pathsonly.json")
const rpo = await runAsync([path.join(HERE, "web-probe.mjs"), "--url", `http://127.0.0.1:${port}/`, "--paths-only", "--json", outPO, "--out", path.join(tmp, "po.md"), "--delay", "5", "--quiet"])
let repPO = null
try { repPO = JSON.parse(fs.readFileSync(outPO, "utf8")) } catch {}
const poIds = repPO ? repPO.findings.map((f) => f.id) : []
if (rpo.status === 0 && repPO && repPO.pathsOnly === true && poIds.includes("exposed_env") && !poIds.some((id) => ["missing_security_headers", "cookie_flags", "secret_in_js", "endpoints_found", "weak_csp"].includes(id)) && repPO.stats.jsFetched === 0) {
  console.log("PASS --paths-only probes paths only (env found, no header/cookie/JS analysis)"); pass++
} else { console.log("FAIL --paths-only", rpo.status, repPO && repPO.pathsOnly, poIds); fail++ }

// --paths-only + --active: path probing still runs (new Spring paths included) but active checks stay skipped
const outPOA = path.join(tmp, "web-report-pathsonly-active.json")
const rpoa = await runAsync([path.join(HERE, "web-probe.mjs"), "--url", `http://127.0.0.1:${port}/`, "--paths-only", "--active", "--json", outPOA, "--out", path.join(tmp, "poa.md"), "--delay", "5", "--quiet"])
let repPOA = null
try { repPOA = JSON.parse(fs.readFileSync(outPOA, "utf8")) } catch {}
const poaIds = repPOA ? repPOA.findings.map((f) => f.id) : []
if (rpoa.status === 0 && repPOA && repPOA.pathsOnly === true && poaIds.includes("actuator_mappings_exposed") && poaIds.includes("trace_exposed") && !poaIds.some((id) => id === "http_methods" || id === "risky_methods_allowed" || id.startsWith("cors_preflight"))) {
  console.log("PASS --paths-only + --active skips active checks, still finds new paths"); pass++
} else { console.log("FAIL --paths-only + --active", rpoa.status, repPOA && repPOA.pathsOnly, poaIds); fail++ }

// --paths-only + --output-dir: md + json + headers land under the directory, path findings present
const poDir = path.join(tmp, "po-out")
const rpod = await runAsync([path.join(HERE, "web-probe.mjs"), "--url", `http://127.0.0.1:${port}/`, "--paths-only", "--output-dir", poDir, "--delay", "5", "--quiet"])
let repPOD = null
try { repPOD = JSON.parse(fs.readFileSync(path.join(poDir, "web-report.json"), "utf8")) } catch {}
const poFiles = fs.existsSync(poDir) ? fs.readdirSync(poDir).sort() : []
const podIds = repPOD ? repPOD.findings.map((f) => f.id) : []
if (rpod.status === 0 && repPOD && repPOD.pathsOnly === true && poFiles.join(",") === "web-headers.txt,web-report.json,web-report.md" && podIds.includes("metrics_exposed") && podIds.includes("env_exposed") && !podIds.includes("missing_security_headers")) {
  console.log(`PASS --paths-only + --output-dir (${poFiles.join(", ")})`); pass++
} else { console.log("FAIL --paths-only + --output-dir", rpod.status, poFiles, podIds); fail++ }

// --exclude regex regression: matching paths are skipped, other findings remain
const outEx = path.join(tmp, "web-report-exclude.json")
const rex = await runAsync([path.join(HERE, "web-probe.mjs"), "--url", `http://127.0.0.1:${port}/`, "--exclude", "phpinfo|\\.DS_Store", "--json", outEx, "--out", path.join(tmp, "ex.md"), "--delay", "5", "--quiet"])
let repEx = null
try { repEx = JSON.parse(fs.readFileSync(outEx, "utf8")) } catch {}
if (rex.status === 0 && repEx && repEx.exclude === "phpinfo|\\.DS_Store" && !repEx.findings.some((f) => f.id === "phpinfo_exposed" || f.id === "ds_store_exposed") && repEx.findings.some((f) => f.id === "exposed_env")) {
  console.log("PASS --exclude skips matching paths (phpinfo/.DS_Store gone, env still found)"); pass++
} else { console.log("FAIL --exclude", rex.status, repEx && repEx.findings.map((f) => f.id)); fail++ }

// --path-list regression: paths read from a file are probed and reported as exposed_path
const pathFile = path.join(tmp, "paths.txt")
fs.writeFileSync(pathFile, "# comment line\n/secret-admin\n/nope-404\n", "utf8")
const outPL = path.join(tmp, "web-report-pathlist.json")
const rpl = await runAsync([path.join(HERE, "web-probe.mjs"), "--url", `http://127.0.0.1:${port}/`, "--path-list", pathFile, "--json", outPL, "--out", path.join(tmp, "pl.md"), "--delay", "5", "--quiet"])
let repPL = null
try { repPL = JSON.parse(fs.readFileSync(outPL, "utf8")) } catch {}
if (rpl.status === 0 && repPL && repPL.findings.some((f) => f.id === "exposed_path" && f.title.includes("/secret-admin")) && !repPL.findings.some((f) => f.title.includes("/nope-404"))) {
  console.log("PASS --path-list probes file paths (/secret-admin exposed, 404 ignored)"); pass++
} else { console.log("FAIL --path-list", rpl.status, repPL && repPL.findings.map((f) => f.id)); fail++ }

// new env/api-docs paths: .env.local, .env.production and /api/swagger.json must raise findings
const envLocal = report.findings.filter((f) => f.id === "exposed_env" && f.title.includes("/.env.local")).length
const envProd = report.findings.filter((f) => f.id === "exposed_env" && f.title.includes("/.env.production")).length
const apiDocs = report.findings.filter((f) => f.id === "api_docs_exposed" && f.title.includes("/api/swagger.json")).length
if (envLocal === 1 && envProd === 1 && apiDocs === 1) {
  console.log("PASS .env.local + .env.production + /api/swagger.json findings"); pass++
} else { console.log("FAIL env/api-docs paths", envLocal, envProd, apiDocs); fail++ }

// combined --path-list + --exposed-list: both are probed, duplicates collapse to a single request/finding
const comboFile = path.join(tmp, "combo-paths.txt")
fs.writeFileSync(comboFile, "/debug/status\n/secret-admin\n", "utf8")
const outComboBase = path.join(tmp, "web-report-combo-base.json")
const rcBase = await runAsync([path.join(HERE, "web-probe.mjs"), "--url", `http://127.0.0.1:${port}/`, "--path-list", comboFile, "--json", outComboBase, "--out", path.join(tmp, "combo-base.md"), "--delay", "5", "--quiet"])
let repComboBase = null
try { repComboBase = JSON.parse(fs.readFileSync(outComboBase, "utf8")) } catch {}
// same path (/debug/status) repeated via --exposed-list must not add a request or duplicate the finding
const outCombo = path.join(tmp, "web-report-combo.json")
const rcombo = await runAsync([path.join(HERE, "web-probe.mjs"), "--url", `http://127.0.0.1:${port}/`, "--path-list", comboFile, "--exposed-list", "/debug/status,/extra-combo-404", "--json", outCombo, "--out", path.join(tmp, "combo.md"), "--delay", "5", "--quiet"])
let repCombo = null
try { repCombo = JSON.parse(fs.readFileSync(outCombo, "utf8")) } catch {}
const dupDebug = repCombo ? repCombo.findings.filter((f) => f.id === "exposed_path" && f.title.includes("/debug/status")).length : 0
const hasAdmin = repCombo ? repCombo.findings.some((f) => f.id === "exposed_path" && f.title.includes("/secret-admin")) : false
const hasExtra = repCombo ? repCombo.findings.some((f) => f.id === "exposed_path" && f.title.includes("/extra-combo-404")) : false
if (rcBase.status === 0 && rcombo.status === 0 && hasAdmin && dupDebug === 1 && !hasExtra && repComboBase && repCombo.stats.requests === repComboBase.stats.requests + 1) {
  console.log("PASS --path-list + --exposed-list combined (shared path deduped, one extra 404 probe only)"); pass++
} else { console.log("FAIL combined paths", rcBase.status, rcombo.status, hasAdmin, dupDebug, hasExtra, repComboBase && repComboBase.stats.requests, repCombo && repCombo.stats.requests); fail++ }

// --path-list with a missing file: WARNING on stderr, scan still runs and exits 0
const outPLm = path.join(tmp, "web-report-pathlist-missing.json")
const rplm = await runAsync([path.join(HERE, "web-probe.mjs"), "--url", `http://127.0.0.1:${port}/`, "--path-list", path.join(tmp, "does-not-exist.txt"), "--json", outPLm, "--out", path.join(tmp, "plm.md"), "--delay", "5", "--quiet"])
if (rplm.status === 0 && /WARNING: --path-list file not found/.test(rplm.stderr) && fs.existsSync(outPLm)) {
  console.log("PASS --path-list missing file warns and continues"); pass++
} else { console.log("FAIL --path-list missing file", rplm.status, rplm.stderr.slice(0, 100)); fail++ }

// --header / --cookie regression: custom request headers reach the server on every request
const outHdr = path.join(tmp, "web-report-headers.json")
const rh = await runAsync([path.join(HERE, "web-probe.mjs"), "--url", `http://127.0.0.1:${port}/`, "--header", "X-Test: abc", "--header", "X-Two: 2", "--cookie", "sid=xyz", "--json", outHdr, "--out", path.join(tmp, "hdr.md"), "--delay", "5", "--quiet"])
let repH = null
try { repH = JSON.parse(fs.readFileSync(outHdr, "utf8")) } catch {}
if (rh.status === 0 && seenHeaders["x-test"] === "abc" && seenHeaders["x-two"] === "2" && seenHeaders["cookie"] === "sid=xyz" && repH && repH.cookieSet === true && (repH.customHeaderNames || []).includes("x-test") && (repH.customHeaderNames || []).includes("cookie")) {
  console.log(`PASS --header/--cookie sent on requests (${repH.customHeaderNames.join(", ")})`); pass++
} else { console.log("FAIL --header/--cookie", rh.status, seenHeaders["x-test"], seenHeaders["cookie"], repH && repH.customHeaderNames); fail++ }

// --basic-auth / --bearer regression
const outAuth = path.join(tmp, "web-report-basic.json")
const rba = await runAsync([path.join(HERE, "web-probe.mjs"), "--url", `http://127.0.0.1:${port}/`, "--basic-auth", "user:pass", "--json", outAuth, "--out", path.join(tmp, "ba.md"), "--delay", "5", "--quiet"])
let repBA = null
try { repBA = JSON.parse(fs.readFileSync(outAuth, "utf8")) } catch {}
const expectBasic = "Basic " + Buffer.from("user:pass").toString("base64")
if (rba.status === 0 && seenHeaders.authorization === expectBasic && repBA && repBA.authMode === "basic") {
  console.log("PASS --basic-auth sends Basic authorization header"); pass++
} else { console.log("FAIL --basic-auth", rba.status, seenHeaders.authorization, repBA && repBA.authMode); fail++ }
const outBearer = path.join(tmp, "web-report-bearer.json")
const rbr = await runAsync([path.join(HERE, "web-probe.mjs"), "--url", `http://127.0.0.1:${port}/`, "--bearer", "tok-123", "--json", outBearer, "--out", path.join(tmp, "br.md"), "--delay", "5", "--quiet"])
let repBR = null
try { repBR = JSON.parse(fs.readFileSync(outBearer, "utf8")) } catch {}
if (rbr.status === 0 && seenHeaders.authorization === "Bearer tok-123" && repBR && repBR.authMode === "bearer") {
  console.log("PASS --bearer sends Bearer authorization header"); pass++
} else { console.log("FAIL --bearer", rbr.status, seenHeaders.authorization, repBR && repBR.authMode); fail++ }

// --output-dir regression: report md + json + raw headers all land under the directory
const outDir = path.join(tmp, "probe-out")
const rdir = await runAsync([path.join(HERE, "web-probe.mjs"), "--url", `http://127.0.0.1:${port}/`, "--output-dir", outDir, "--delay", "10", "--quiet"])
let repDir = null
try { repDir = JSON.parse(fs.readFileSync(path.join(outDir, "web-report.json"), "utf8")) } catch {}
const filesDir = fs.existsSync(outDir) ? fs.readdirSync(outDir).sort() : []
if (rdir.status === 0 && repDir && /web-headers\.txt$/.test(repDir.headerFile || "") && filesDir.join(",") === "web-headers.txt,web-report.json,web-report.md") {
  console.log(`PASS --output-dir writes md + json + headers (${filesDir.join(", ")})`); pass++
} else { console.log("FAIL --output-dir", rdir.status, filesDir, repDir && repDir.headerFile); fail++ }

// custom exposed list regression: --exposed-list adds /debug/status probe
const outCustom = path.join(tmp, "web-report-custom.json")
const rc = await runAsync([path.join(HERE, "web-probe.mjs"), "--url", `http://127.0.0.1:${port}/`, "--exposed-list", "/debug/status", "--json", outCustom, "--out", path.join(tmp, "custom.md"), "--delay", "10", "--quiet"])
let repC = null
try { repC = JSON.parse(fs.readFileSync(outCustom, "utf8")) } catch {}
if (rc.status === 0 && repC && repC.findings.some((f) => f.id === "exposed_path" && f.title.includes("/debug/status"))) {
  console.log("PASS --exposed-list: /debug/status exposed_path finding"); pass++
} else { console.log("FAIL --exposed-list finding"); fail++ }

// --slow retry on 429 + --header-out raw headers dump
rateLimitOnce = true
const outSlow = path.join(tmp, "web-report-slow.json")
const hdrFile = path.join(tmp, "headers.txt")
const rs = await runAsync([path.join(HERE, "web-probe.mjs"), "--url", `http://127.0.0.1:${port}/`, "--slow", "--delay", "10", "--header-out", hdrFile, "--json", outSlow, "--out", path.join(tmp, "slow.md"), "--quiet"])
let repS = null
try { repS = JSON.parse(fs.readFileSync(outSlow, "utf8")) } catch {}
if (rs.status === 0 && repS && repS.findings.some((f) => f.id === "robots_txt") && repS.slow === true && repS.finalDelayMs >= 10) {
  console.log(`PASS --slow: 429 retried, robots_txt found, finalDelayMs=${repS.finalDelayMs}`); pass++
} else { console.log("FAIL --slow retry", repS && repS.findings.map((f) => f.id), repS && repS.slow); fail++ }
if (repS && repS.retryAfterMs === 100) { console.log("PASS --slow: Retry-After 0.1s applied (retryAfterMs=100)"); pass++ }
else { console.log("FAIL --slow Retry-After:", repS && repS.retryAfterMs); fail++ }
const hdrText = fs.existsSync(hdrFile) ? fs.readFileSync(hdrFile, "utf8") : ""
if (hdrText.startsWith("# http://127.0.0.1:") && /content-type:\s*text\/html/i.test(hdrText) && repS && repS.headerFile) {
  console.log("PASS --header-out writes raw root headers"); pass++
} else { console.log("FAIL --header-out"); fail++ }
rateLimitOnce = false

// --user-agent regression
const outUA = path.join(tmp, "web-report-ua.json")
const ru = await runAsync([path.join(HERE, "web-probe.mjs"), "--url", `http://127.0.0.1:${port}/`, "--user-agent", "GaugeProbe/9.9", "--delay", "5", "--json", outUA, "--out", path.join(tmp, "ua.md"), "--quiet"])
let repU = null
try { repU = JSON.parse(fs.readFileSync(outUA, "utf8")) } catch {}
if (ru.status === 0 && seenUA === "GaugeProbe/9.9" && repU && repU.userAgent === "GaugeProbe/9.9") {
  console.log("PASS --user-agent sent as custom UA"); pass++
} else { console.log("FAIL --user-agent seenUA=" + seenUA); fail++ }

// --max-redirects regression: chain /r1 -> /r2 -> / ; limit 1 stops at /r2, default reaches /
const outR1 = path.join(tmp, "web-report-r1limit.json")
const rr1 = await runAsync([path.join(HERE, "web-probe.mjs"), "--url", `http://127.0.0.1:${port}/r1`, "--max-redirects", "1", "--delay", "5", "--json", outR1, "--out", path.join(tmp, "r1.md"), "--quiet"])
let repR1 = null
try { repR1 = JSON.parse(fs.readFileSync(outR1, "utf8")) } catch {}
if (rr1.status === 0 && repR1 && /\/r2$/.test(repR1.finalUrl) && repR1.maxRedirects === 1 && repR1.findings.some((f) => f.id === "redirected")) {
  console.log(`PASS --max-redirects 1 stops at ${repR1.finalUrl}`); pass++
} else { console.log("FAIL --max-redirects 1", repR1 && repR1.finalUrl, repR1 && repR1.maxRedirects); fail++ }
const outR3 = path.join(tmp, "web-report-r3.json")
const rr3 = await runAsync([path.join(HERE, "web-probe.mjs"), "--url", `http://127.0.0.1:${port}/r1`, "--insecure", "--delay", "5", "--json", outR3, "--out", path.join(tmp, "r3.md"), "--quiet"])
let repR3 = null
try { repR3 = JSON.parse(fs.readFileSync(outR3, "utf8")) } catch {}
if (rr3.status === 0 && repR3 && /\/$/.test(repR3.finalUrl) && repR3.insecure === true && repR3.findings.some((f) => f.id === "exposed_env")) {
  console.log("PASS --insecure flag + full 2-hop redirect chain reaches / with findings"); pass++
} else { console.log("FAIL --insecure/redirect chain", repR3 && repR3.finalUrl, repR3 && repR3.insecure); fail++ }

// payload listing check
const pl = spawnSync(process.execPath, [path.join(HERE, "web-probe.mjs"), "--list-payloads", "jwt"], { encoding: "utf8" })
if (pl.status === 0 && pl.stdout.includes("alg") && pl.stdout.includes("none")) { console.log("PASS --list-payloads jwt"); pass++ } else { console.log("FAIL --list-payloads jwt"); fail++ }
const all = spawnSync(process.execPath, [path.join(HERE, "web-probe.mjs"), "--list-payloads"], { encoding: "utf8" })
console.log("payload categories:", all.stdout.trim().split(/\r?\n/).length)

server.close()
console.log(`web-probe tests: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
