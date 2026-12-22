#!/usr/bin/env node
// language: JavaScript (ESM), file: web-probe.mjs, runtime: Node 18+
// Passive web recon/probe distilled from PayloadsAllTheThings + HackTricks + bug bounty recon:
// security headers, CORS, cookie flags, exposed files, secrets/endpoints in same-origin JS,
// source maps, JWT cookie headers. Politeness: low rate (--delay ms), read-only GET only.
// usage: node web-probe.mjs --url https://target [--out web-report.md] [--json web-report.json]
//        node web-probe.mjs --list-payloads [category]
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const argOf = (flag, def) => {
  const i = argv.indexOf(flag)
  return i >= 0 ? argv[i + 1] : def
}
const PAYLOADS_PATH = path.resolve(HERE, "..", "..", "skills", "gauge-hacker", "references", "knowledge", "payloads.json")

if (argv.includes("--list-payloads")) {
  const idx = argv.indexOf("--list-payloads")
  const cat = argv[idx + 1] && !argv[idx + 1].startsWith("--") ? argv[idx + 1] : ""
  const db = JSON.parse(fs.readFileSync(PAYLOADS_PATH, "utf8"))
  if (cat) {
    const list = db.categories[cat]
    if (!list) { console.error("unknown category:", cat, "| have:", Object.keys(db.categories).join(", ")); process.exit(1) }
    for (const p of list) console.log(p)
  } else {
    for (const [k, v] of Object.entries(db.categories)) console.log(`${k.padEnd(20)} ${v.length} payload(s)`)
  }
  process.exit(0)
}

const URL_ARG = argOf("--url")
if (!URL_ARG) { console.error("usage: node web-probe.mjs --url <url> [--out report.md] [--json report.json]"); process.exit(1) }
const BASE = new URL(URL_ARG)
const TIMEOUT = Number(argOf("--timeout", "10000"))
const DELAY = Number(argOf("--delay", "300"))
const MAX_JS = Number(argOf("--max-js", "6"))
const OUTPUT_DIR = argOf("--output-dir", "")
if (OUTPUT_DIR) fs.mkdirSync(OUTPUT_DIR, { recursive: true })
const OUT_MD = argOf("--out", OUTPUT_DIR ? path.join(OUTPUT_DIR, "web-report.md") : path.join(HERE, "web-report.md"))
const OUT_JSON = argOf("--json", OUTPUT_DIR ? path.join(OUTPUT_DIR, "web-report.json") : path.join(HERE, "web-report.json"))
const QUIET = argv.includes("--quiet")
const ACTIVE = argv.includes("--active")
const SLOW = argv.includes("--slow")
const HEADER_OUT = argOf("--header-out", OUTPUT_DIR ? path.join(OUTPUT_DIR, "web-headers.txt") : "")
const USER_AGENT = argOf("--user-agent", "Mozilla/5.0 (gauge-web-probe)")
const MAX_REDIRECTS = Math.max(0, Number(argOf("--max-redirects", "3")) || 0)
const INSECURE = argv.includes("--insecure")
if (INSECURE) process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0"
let delayMs = Math.max(0, DELAY || 0)
const CUSTOM_EXPOSED = (argOf("--exposed-list", "") || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean)
const PATH_LIST_FILE = argOf("--path-list", "")
if (PATH_LIST_FILE && !fs.existsSync(PATH_LIST_FILE)) console.error(`WARNING: --path-list file not found: ${PATH_LIST_FILE}`)
const PATH_LIST = PATH_LIST_FILE && fs.existsSync(PATH_LIST_FILE)
  ? fs.readFileSync(PATH_LIST_FILE, "utf8").split(/\r?\n/).map((s) => s.trim()).filter((s) => s && !s.startsWith("#"))
  : []
const EXTRA_PATHS = [...CUSTOM_EXPOSED, ...PATH_LIST]
// --header "K: V" may be repeated; --cookie "a=b; c=d" sets the cookie header for every request.
const CUSTOM_HEADERS = {}
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--header" && argv[i + 1]) {
    const idx = argv[i + 1].indexOf(":")
    if (idx > 0) CUSTOM_HEADERS[argv[i + 1].slice(0, idx).trim().toLowerCase()] = argv[i + 1].slice(idx + 1).trim()
  }
}
const COOKIE = argOf("--cookie", "")
if (COOKIE) CUSTOM_HEADERS.cookie = COOKIE
const BASIC_AUTH = argOf("--basic-auth", "")
const BEARER = argOf("--bearer", "")
if (BASIC_AUTH) CUSTOM_HEADERS.authorization = "Basic " + Buffer.from(BASIC_AUTH, "utf8").toString("base64")
if (BEARER) CUSTOM_HEADERS.authorization = "Bearer " + BEARER
const AUTH_MODE = BEARER ? "bearer" : BASIC_AUTH ? "basic" : "none"
const PATHS_ONLY = argv.includes("--paths-only")
const EXCLUDE_SRC = argOf("--exclude", "")
let EXCLUDE_RE = null
if (EXCLUDE_SRC) {
  try { EXCLUDE_RE = new RegExp(EXCLUDE_SRC, "i") }
  catch (e) { console.error(`WARNING: invalid --exclude regex ignored: ${EXCLUDE_SRC} (${e.message})`) }
}
const EXPOSED_PATHS = [
  ...new Set([
    "/.env",
    "/.env.local",
    "/.env.production",
    "/.git/HEAD",
    "/.git/config",
    "/.svn/entries",
    "/.svn/wc.db",
    "/.idea/workspace.xml",
    "/.hg/requires",
    "/robots.txt",
    "/sitemap.xml",
    "/package.json",
    "/.well-known/security.txt",
    "/.well-known/change-password",
    "/.well-known/openid-configuration",
    "/.well-known/jwks.json",
    "/.well-known/assetlinks.json",
    "/.well-known/apple-app-site-association",
    "/.dockercfg",
    "/docker-compose.yml",
    "/actuator/env",
    "/actuator/health",
    "/actuator/info",
    "/actuator/mappings",
    "/actuator/beans",
    "/trace",
    "/env",
    "/metrics",
    "/server-status",
    "/.DS_Store",
    "/.git/logs/HEAD",
    "/phpinfo.php",
    "/.aws/credentials",
    "/backup.zip",
    "/config.json",
    "/.docker/config.json",
    "/web.config",
    "/appsettings.json",
    "/openapi.json",
    "/swagger.json",
    "/api/swagger.json",
    "/api-docs",
    ...EXTRA_PATHS.map((p) => (p.startsWith("/") ? p : "/" + p)),
  ]),
]
const VERSION_HINTS = [
  { re: /Apache\/2\.4\.(?:4[0-9]|[1-3][0-9]|[0-9])(?!\d)/i, hint: "Apache 2.4.0–2.4.49: CVE-2021-41773 / CVE-2021-42013 (path traversal → RCE); 2.4.50: CVE-2021-42013" },
  { re: /Apache\/2\.[0-3](?:\.|\b)/i, hint: "Apache 2.0–2.3 EOL (từ 2017) — nhiều CVE cũ, nâng cấp" },
  { re: /nginx\/1\.(?:[0-9]|1[0-9]|2[0-2])(?:\.|\b)/i, hint: "nginx ≤ 1.22 cũ — tra CVE theo bản cụ thể; HTTP/2 Rapid Reset ảnh hưởng 1.25.0–1.25.2 (CVE-2023-44487)" },
  { re: /PHP\/[5-7]\./i, hint: "PHP 5–7 EOL — nhiều CVE; kiểm tra bản cụ thể" },
  { re: /IIS\/[6-7]/i, hint: "IIS 6/7 cũ — nhiều CVE; xem bản vá" },
  { re: /OpenSSL\/1\.0\./i, hint: "OpenSSL 1.0 EOL — Heartbleed CVE-2014-0160 nếu < 1.0.1g" },
  { re: /lighttpd\/1\.4/i, hint: "lighttpd 1.4 cũ — kiểm tra CVE theo bản" },
]
const SECRET_PATTERNS = [
  ["aws_access_key", /AKIA[0-9A-Z]{16}/g],
  ["google_api_key", /AIza[0-9A-Za-z\-_]{35}/g],
  ["stripe_live_key", /sk_live_[0-9a-zA-Z]{24,}/g],
  ["github_token", /gh[pousr]_[0-9A-Za-z]{36}/g],
  ["slack_token", /xox[baprs]-[0-9A-Za-z-]{10,}/g],
  ["private_key_block", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g],
  ["jwt_literal", /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g],
  ["supabase_url", /https:\/\/[a-z0-9]{15,}\.supabase\.co/g],
]
const SEC_HEADERS = ["content-security-policy", "strict-transport-security", "x-content-type-options", "x-frame-options", "referrer-policy", "permissions-policy"]
const findings = []
const stats = { requests: 0, jsFetched: 0, endpoints: new Set(), secretsFound: 0, retryAfterMs: 0 }
const addFinding = (id, severity, title, detail, evidence = "") => findings.push({ id, severity, title, detail, evidence: String(evidence).slice(0, 300) })

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const pause = () => (delayMs > 0 ? sleep(delayMs) : Promise.resolve())
const originHeader = "https://evil.example"

function parseRetryAfter(headers) {
  const v = headers.get("retry-after")
  if (!v) return 0
  const sec = Number(v)
  if (Number.isFinite(sec)) return Math.max(0, sec * 1000)
  const t = Date.parse(v)
  if (!Number.isNaN(t)) return Math.max(0, t - Date.now())
  return 0
}

async function get(url, extraHeaders = {}, maxBytes = 2_000_000, method = "GET") {
  let attempt = 0
  while (true) {
    try {
      stats.requests++
      const res = await fetch(url, {
        method,
        redirect: "manual",
        headers: { "user-agent": USER_AGENT, accept: "*/*", ...CUSTOM_HEADERS, ...extraHeaders },
        signal: AbortSignal.timeout(TIMEOUT),
      })
      if (SLOW && (res.status === 429 || res.status === 503) && attempt < 2) {
        attempt++
        const ra = parseRetryAfter(res.headers)
        if (ra > 0) {
          stats.retryAfterMs = Math.min(Math.round(ra), 5000)
          delayMs = Math.min(Math.max(stats.retryAfterMs, 50), 5000)
        } else {
          delayMs = Math.min(Math.max(delayMs * 2, 250), 5000)
        }
        await sleep(delayMs)
        continue
      }
      if (SLOW && res.status >= 200 && res.status < 400) delayMs = Math.max(Math.ceil(delayMs * 0.9), Math.max(0, DELAY || 0))
      const ct = res.headers.get("content-type") || ""
      const buf = Buffer.from(await res.arrayBuffer())
      const text = buf.subarray(0, maxBytes).toString("utf8")
      return { status: res.status, headers: res.headers, contentType: ct, text, location: res.headers.get("location") || "" }
    } catch (err) {
      return { status: 0, headers: new Headers(), contentType: "", text: "", error: err.message }
    }
  }
}

function decodeJwt(tok) {
  try {
    const [h, p] = tok.split(".")
    const head = JSON.parse(Buffer.from(h.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"))
    const pay = JSON.parse(Buffer.from(p.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"))
    return { head, pay }
  } catch {
    return null
  }
}

function parseCookies(setCookieHeaders) {
  // Headers.getSetCookie exists in Node 20+; fallback to single header
  let arr = []
  try { arr = typeof setCookieHeaders.getSetCookie === "function" ? setCookieHeaders.getSetCookie() : [] } catch {}
  if (!arr.length) { const s = setCookieHeaders.get("set-cookie"); if (s) arr = [s] }
  return arr
}

async function main() {
  const startedAt = new Date().toISOString()
  const t0 = Date.now()
  const baseStr = BASE.toString()

  // 1. root fetch with Origin header (CORS check); follow up to 3 same-site redirects
  let root = await get(BASE.toString(), { origin: originHeader })
  let finalUrl = BASE.toString()
  let redirects = 0
  while (root.status >= 300 && root.status < 400 && root.location && redirects < MAX_REDIRECTS) {
    const next = new URL(root.location, finalUrl)
    if (!/^https?:$/.test(next.protocol)) break
    finalUrl = next.toString()
    await pause()
    root = await get(finalUrl, { origin: originHeader })
    redirects++
  }
  const SITE = new URL(finalUrl)
  if (redirects) addFinding("redirected", "info", `Redirect ${redirects} hop`, finalUrl)
  let headerFile = ""
  if (HEADER_OUT) {
    const lines = [`# ${finalUrl} -> ${root.status}`]
    for (const [k, v] of root.headers.entries()) lines.push(`${k}: ${v}`)
    fs.mkdirSync(path.dirname(path.resolve(HEADER_OUT)), { recursive: true })
    fs.writeFileSync(HEADER_OUT, lines.join("\n") + "\n", "utf8")
    headerFile = path.resolve(HEADER_OUT)
  }
  if (root.status === 0) {
    addFinding("network_error", "info", "Không kết nối được", root.error || "")
  }
  const h = root.headers
  if (PATHS_ONLY) {
    // --paths-only skips header/CORS/cookie/HTML/JS/active analysis and jumps straight to exposed paths
  } else {
  // 2. headers
  const missing = SEC_HEADERS.filter((x) => !h.get(x))
  if (missing.length) addFinding("missing_security_headers", "low", `Thiếu ${missing.length} security header`, missing.join(", "))
  const disclosure = ["server", "x-powered-by", "x-aspnet-version", "x-generator"].map((k) => [k, h.get(k)]).filter(([, v]) => v)
  if (disclosure.length) addFinding("tech_disclosure", "info", "Header lộ tech stack", disclosure.map(([k, v]) => `${k}: ${v}`).join(" | "))
  const xfo = (h.get("x-frame-options") || "").trim().toUpperCase()
  if (xfo && xfo !== "DENY" && xfo !== "SAMEORIGIN") addFinding("weak_xfo", "low", "X-Frame-Options giá trị yếu/không chuẩn", xfo)
  const csp = h.get("content-security-policy") || ""
  if (csp && (csp.includes("'unsafe-inline'") || /(?:^|[\s;])\*(?:[\s;]|$)/.test(csp) || csp.includes("unsafe-eval"))) {
    addFinding("weak_csp", "low", "CSP chứa unsafe-inline/unsafe-eval/wildcard", csp.slice(0, 140))
  }
  const serverAll = `${h.get("server") || ""} ${h.get("x-powered-by") || ""}`
  if (/\b(?:Apache\/(?:1\.|2\.[0-3])|nginx\/(?:0\.|1\.(?:[0-9]\.|1[0-9]|2[0-2]))|PHP\/[5-7]\.[0-4]|PHP\/7\.[0-3]\b|IIS\/[6-7]|OpenSSL\/1\.0|lighttpd\/1\.4)/i.test(serverAll)) {
    addFinding("old_server_version", "low", "Server/X-Powered-By phiên bản cũ", serverAll.trim().slice(0, 100))
  }
  for (const vh of VERSION_HINTS) {
    if (vh.re.test(serverAll)) addFinding("version_cve_hint", "low", "Gợi ý CVE theo version", vh.hint)
  }

  // 3. CORS
  const acao = h.get("access-control-allow-origin")
  const acac = h.get("access-control-allow-credentials")
  if (acao) {
    if (acao === originHeader && acac === "true") addFinding("cors_reflected_credentials", "high", "CORS echo Origin lạ + credentials", `ACAO=${acao} ACAC=${acac}`, `Origin: ${originHeader}`)
    else if (acao === originHeader) addFinding("cors_reflected_origin", "medium", "CORS echo Origin lạ", `ACAO=${acao}`)
    else if (acao === "*") addFinding("cors_wildcard", "low", "CORS wildcard *", acac === "true" ? "ACAO=* + ACAC=true (không hợp lệ trình duyệt)" : "ACAO=*")
  }

  // 4. cookies
  const cookies = parseCookies(h)
  for (const c of cookies) {
    const name = c.split("=")[0].trim()
    const value = (c.split("=")[1] || "").split(";")[0].trim()
    const lower = c.toLowerCase()
    const flags = []
    if (!/;\s*secure\b/.test(lower)) flags.push("Secure")
    if (!/;\s*httponly\b/.test(lower)) flags.push("HttpOnly")
    if (!/;\s*samesite=/.test(lower)) flags.push("SameSite")
    if (flags.length) addFinding("cookie_flags", "low", `Cookie '${name}' thiếu flag`, flags.join(", "), c.slice(0, 160))
    if (/;\s*samesite=none\b/.test(lower) && !/;\s*secure\b/.test(lower)) addFinding("cookie_samesite_none_insecure", "medium", `Cookie '${name}' SameSite=None nhưng thiếu Secure`, c.slice(0, 120))
    if (/^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\./.test(value)) {
      const jwt = decodeJwt(value)
      if (jwt) {
        if (String(jwt.head.alg).toLowerCase() === "none") addFinding("jwt_alg_none", "high", `Cookie '${name}' là JWT alg:none`, "header=" + JSON.stringify(jwt.head))
        else addFinding("jwt_cookie", "info", `Cookie '${name}' là JWT`, `alg=${jwt.head.alg}`)
      }
    }
  }

  // 5. HTML parse
  const html = root.text || ""
  const scripts = [...new Set([...html.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)].map((m) => m[1]))]
  const sameOriginScripts = scripts.map((s) => { try { return new URL(s, SITE).toString() } catch { return "" } }).filter((u) => u && new URL(u).origin === SITE.origin).slice(0, MAX_JS)
  const extScripts = scripts.map((s) => { try { return new URL(s, SITE) } catch { return null } }).filter((u) => u && u.origin !== SITE.origin)
  if (extScripts.length) addFinding("third_party_scripts", "info", `${extScripts.length} script khác origin`, extScripts.slice(0, 5).map((u) => u.host).join(", "))

  // inline endpoints
  for (const m of html.matchAll(/["'`](\/api\/[A-Za-z0-9_\-./]{2,80})["'`]/g)) stats.endpoints.add(m[1])

  // 6. JS bundles
  const jsSecrets = []
  const sourceMaps = []
  let jsTextAll = ""
  for (const url of sameOriginScripts) {
    await pause()
    const r = await get(url)
    if (r.status !== 200) continue
    stats.jsFetched++
    jsTextAll += "\n" + r.text
    for (const [name, re] of SECRET_PATTERNS) {
      for (const m of r.text.matchAll(re)) {
        stats.secretsFound++
        jsSecrets.push({ file: url, type: name, value: m[0].slice(0, 20) + "…" })
      }
    }
    const sm = r.text.match(/\/\/[#@]\s*sourceMappingURL=([^\s*]+)/)
    if (sm) sourceMaps.push(new URL(sm[1], url).toString())
    for (const m of r.text.matchAll(/["'`](\/api\/[A-Za-z0-9_\-./]{2,80})["'`]/g)) stats.endpoints.add(m[1])
    for (const m of r.text.matchAll(/https?:\/\/[A-Za-z0-9._-]+\.[A-Za-z]{2,}/g)) {
      if (/firebaseio|supabase|amazonaws|azurewebsites|workers\.dev|vercel\.app/i.test(m[0])) stats.endpoints.add(m[0])
    }
  }
  for (const s of jsSecrets) addFinding("secret_in_js", "high", `Secret trong JS: ${s.type}`, s.file, s.value)
  if (sourceMaps.length) addFinding("sourcemap_exposed", "low", `${sourceMaps.length} sourceMappingURL trong JS`, sourceMaps.slice(0, 3).join(", "))
  if (stats.endpoints.size) addFinding("endpoints_found", "info", `${stats.endpoints.size} endpoint/path thu thập được`, [...stats.endpoints].slice(0, 12).join(", "))

  // mixed content
  if (SITE.protocol === "https:" && (html.includes("http://") || /<form[^>]+action=["']http:\/\//i.test(html))) addFinding("mixed_content", "low", "HTML chứa URL http:// trên trang https", "")

  // active mode (lab only): preflight CORS + Allow methods
  if (ACTIVE) {
    await pause()
    const pre = await get(
      SITE.toString(),
      {
        origin: originHeader,
        "access-control-request-method": "GET, POST, PUT, DELETE",
        "access-control-request-headers": "authorization, content-type",
      },
      0,
      "OPTIONS",
    ).catch(() => null)
    if (pre && pre.status >= 200 && pre.status < 400) {
      const allow = pre.headers.get("allow") || pre.headers.get("access-control-allow-methods") || ""
      if (allow) addFinding("http_methods", "info", "HTTP methods được phép", allow.slice(0, 120))
      const pacao = pre.headers.get("access-control-allow-origin")
      const pacac = pre.headers.get("access-control-allow-credentials")
      if (pacao === originHeader && pacac === "true") addFinding("cors_preflight_credentials", "high", "CORS preflight echo origin + credentials", `ACAO=${pacao} ACAC=${pacac}`)
      else if (pacao && pacao !== "*") addFinding("cors_preflight_origin", "medium", "CORS preflight echo origin", `ACAO=${pacao}`)
      if (/DELETE|PUT|PATCH/i.test(allow)) addFinding("risky_methods_allowed", "low", "Cho phép method ghi (PUT/DELETE/PATCH)", allow.slice(0, 120))
    }
  }

  }

  // 7. exposed paths
  for (const p of EXPOSED_PATHS) {
    if (EXCLUDE_RE && EXCLUDE_RE.test(p)) continue
    await pause()
    const u = new URL(p, SITE).toString()
    const r = await get(u, {}, 200_000)
    if (p === "/.well-known/change-password" && r.status >= 200 && r.status < 400) {
      addFinding("change_password_endpoint", "info", "Có /.well-known/change-password", `${r.status} ${r.location || u}`)
      continue
    }
    if (r.status !== 200 || !r.text) continue
    const low = r.text.toLowerCase()
    if ((p === "/.env" || p === "/.env.local" || p === "/.env.production") && (/^[A-Z0-9_]+=.+/m.test(r.text) || /(db_|secret|api_key|password)/i.test(r.text))) {
      addFinding("exposed_env", "high", `File ${p} lộ`, u, r.text.split(/\r?\n/).slice(0, 2).join(" | "))
    } else if (p === "/.git/HEAD" && /^(ref:|[0-9a-f]{40})/m.test(r.text)) {
      addFinding("exposed_git", "high", "Lộ .git/HEAD", u, r.text.trim().slice(0, 80))
    } else if (p === "/.git/config" && /\[core\]|\[remote\b/i.test(r.text)) {
      addFinding("exposed_git_config", "high", "Lộ .git/config", u, r.text.replace(/\s+/g, " ").slice(0, 120))
    } else if (p === "/.svn/entries" && (/^\d+\s*$/m.test(r.text) || /svn|dir\b/i.test(r.text))) {
      addFinding("exposed_svn", "high", "Lộ .svn/entries", u, r.text.replace(/\s+/g, " ").slice(0, 100))
    } else if (p === "/.svn/wc.db" && /^SQLite format 3/.test(r.text)) {
      addFinding("exposed_svn_wc", "high", "Lộ .svn/wc.db (SQLite working copy — đọc được source cũ)", u, "SQLite format 3 header")
    } else if (p === "/.idea/workspace.xml" && /<project version=|<component name="ChangeListManager"/.test(r.text)) {
      addFinding("idea_workspace_exposed", "medium", "Lộ .idea/workspace.xml (JetBrains)", u, r.text.replace(/\s+/g, " ").slice(0, 120))
    } else if (p === "/.hg/requires" && /(dotencode|fncache|store|revlog|generaldelta)/i.test(r.text)) {
      addFinding("exposed_hg", "high", "Lộ .hg/requires (Mercurial)", u, r.text.replace(/\s+/g, " ").slice(0, 100))
    } else if (p === "/.well-known/openid-configuration" && /"issuer"\s*:/.test(r.text)) {
      addFinding("openid_config_exposed", "info", "OpenID configuration công khai", u, r.text.replace(/\s+/g, " ").slice(0, 120))
    } else if (p === "/.well-known/jwks.json" && /"keys"\s*:\s*\[/.test(r.text)) {
      addFinding("jwks_exposed", "info", "JWKS công khai (.well-known/jwks.json)", u, `${(r.text.match(/"kid"/g) || []).length} key(s) public`)
    } else if (p === "/.well-known/assetlinks.json" && /"relation"\s*:\s*\[|"target"\s*:/.test(r.text)) {
      addFinding("assetlinks_exposed", "info", "Android assetlinks.json công khai", u, r.text.replace(/\s+/g, " ").slice(0, 120))
    } else if (p === "/.well-known/apple-app-site-association" && /"applinks"\s*:|"webcredentials"\s*:/.test(r.text)) {
      addFinding("apple_app_site_association", "info", "Apple app-site-association công khai", u, r.text.replace(/\s+/g, " ").slice(0, 120))
    } else if (p === "/actuator/env" && /"propertySources"|"activeProfiles"/.test(r.text)) {
      addFinding("actuator_env_exposed", "high", "Lộ /actuator/env (Spring Boot)", u, r.text.replace(/\s+/g, " ").slice(0, 120))
    } else if (p === "/actuator/health" && /"status"\s*:\s*"(UP|DOWN|OUT_OF_SERVICE)"/.test(r.text)) {
      addFinding("actuator_health_exposed", "info", "Lộ /actuator/health (Spring Boot)", u, r.text.replace(/\s+/g, " ").slice(0, 120))
    } else if (p === "/actuator/info" && /"(git|build|version|app)"\s*:/.test(r.text)) {
      addFinding("actuator_info_exposed", "info", "Lộ /actuator/info (Spring Boot)", u, r.text.replace(/\s+/g, " ").slice(0, 120))
    } else if (p === "/actuator/mappings" && /"mappings"\s*:|"contexts"\s*:/.test(r.text)) {
      addFinding("actuator_mappings_exposed", "medium", "Lộ /actuator/mappings (danh sách route)", u, r.text.replace(/\s+/g, " ").slice(0, 120))
    } else if (p === "/actuator/beans" && /"beans"\s*:/.test(r.text)) {
      addFinding("actuator_beans_exposed", "medium", "Lộ /actuator/beans (Spring Boot)", u, r.text.replace(/\s+/g, " ").slice(0, 120))
    } else if (p === "/trace" && /"traces"\s*:\s*\[/.test(r.text)) {
      addFinding("trace_exposed", "medium", "Lộ /trace (Spring Boot httptrace)", u, r.text.replace(/\s+/g, " ").slice(0, 120))
    } else if (p === "/env" && /"propertySources"|"activeProfiles"/.test(r.text)) {
      addFinding("env_exposed", "high", "Lộ /env (Spring Boot env)", u, r.text.replace(/\s+/g, " ").slice(0, 120))
    } else if (p === "/metrics" && /^# (HELP|TYPE) \w+/m.test(r.text)) {
      addFinding("metrics_exposed", "medium", "Lộ /metrics (Prometheus)", u, `${(r.text.match(/^# HELP /gm) || []).length} metric(s) exposed`)
    } else if (p === "/server-status" && /Apache Server Status|Server Version|Total accesses/i.test(r.text)) {
      addFinding("server_status_exposed", "medium", "Lộ /server-status (Apache mod_status)", u, r.text.replace(/\s+/g, " ").slice(0, 120))
    } else if (p === "/.git/logs/HEAD" && /[0-9a-f]{40} [0-9a-f]{40} .+ <.+> \d+ [+-]\d{4}/.test(r.text)) {
      addFinding("exposed_git_log", "high", "Lộ .git/logs/HEAD (reflog)", u, r.text.split(/\r?\n/)[0].slice(0, 120))
    } else if (p === "/phpinfo.php" && /phpinfo\(\)|PHP Version|PHP Credits/i.test(r.text)) {
      addFinding("phpinfo_exposed", "high", "Lộ phpinfo.php", u, r.text.replace(/\s+/g, " ").slice(0, 120))
    } else if (p === "/.aws/credentials" && /aws_access_key_id|aws_secret_access_key/i.test(r.text)) {
      addFinding("aws_credentials_exposed", "critical", "Lộ .aws/credentials", u, r.text.replace(/\s+/g, " ").slice(0, 120))
    } else if (p === "/backup.zip" && /^PK\u0003\u0004/.test(r.text)) {
      addFinding("backup_archive_exposed", "medium", "Lộ backup.zip", u, `${r.text.length} bytes, PK zip header`)
    } else if (p === "/config.json" && /"(password|secret|api_key|apiKey|database)"\s*:/i.test(r.text)) {
      addFinding("config_json_exposed", "high", "Lộ config.json chứa secret", u, r.text.replace(/\s+/g, " ").slice(0, 120))
    } else if (p === "/.docker/config.json" && /"auths"\s*:/.test(r.text) && /"auth"\s*:/.test(r.text)) {
      addFinding("docker_config_exposed", "high", "Lộ .docker/config.json (registry auth)", u, r.text.replace(/\s+/g, " ").slice(0, 100))
    } else if (p === "/web.config" && /<configuration|connectionString/i.test(r.text)) {
      addFinding("web_config_exposed", "high", "Lộ web.config (ASP.NET)", u, r.text.replace(/\s+/g, " ").slice(0, 120))
    } else if (p === "/appsettings.json" && /"(ConnectionStrings|Password|ApiKey|Secret)"\s*:/i.test(r.text)) {
      addFinding("appsettings_exposed", "high", "Lộ appsettings.json (.NET)", u, r.text.replace(/\s+/g, " ").slice(0, 120))
    } else if (p === "/.DS_Store" && /Bud1/.test(r.text)) {
      addFinding("ds_store_exposed", "low", "Lộ .DS_Store (liệt kê file/thư mục)", u, "Bud1 magic header")
    } else if (p === "/.dockercfg" && /"auth"\s*:/.test(r.text)) {
      addFinding("dockercfg_exposed", "critical", "Lộ .dockercfg (registry auth)", u, r.text.replace(/\s+/g, " ").slice(0, 100))
    } else if (p === "/docker-compose.yml" && /^\s*services\s*:/m.test(r.text)) {
      addFinding("docker_compose_exposed", "medium", "Lộ docker-compose.yml", u, r.text.replace(/\s+/g, " ").slice(0, 120))
    } else if (p === "/package.json" && /"dependencies"|"name"\s*:/i.test(r.text)) {
      addFinding("exposed_package_json", "medium", "Lộ package.json", u, r.text.replace(/\s+/g, " ").slice(0, 120))
    } else if (p === "/robots.txt" && /(disallow|allow):/i.test(r.text)) {
      addFinding("robots_txt", "info", "robots.txt có", r.text.replace(/\s+/g, " ").slice(0, 160))
    } else if (p === "/sitemap.xml" && /<(urlset|sitemapindex)/i.test(r.text)) {
      addFinding("sitemap", "info", "sitemap.xml có", u)
    } else if (p === "/.well-known/security.txt" && /contact\s*:/i.test(r.text)) {
      addFinding("security_txt", "info", "security.txt có", r.text.replace(/\s+/g, " ").slice(0, 140))
      const exp = (r.text.match(/^\s*Expires\s*:\s*(\S+)/im) || [])[1]
      if (exp) {
        const t = Date.parse(exp)
        if (!Number.isNaN(t) && t < Date.now()) addFinding("security_txt_expired", "low", "security.txt hết hạn (Expires quá khứ)", exp)
      }
    } else if ((p === "/openapi.json" || p === "/swagger.json" || p === "/api/swagger.json") && /"(openapi|swagger)"\s*:\s*"\d/i.test(r.text)) {
      addFinding("api_docs_exposed", "medium", `API docs lộ (${p})`, u, r.text.replace(/\s+/g, " ").slice(0, 120))
    } else if (p === "/api-docs" && /swagger-ui|redoc|"openapi"\s*:/i.test(r.text)) {
      addFinding("api_docs_exposed", "medium", "Swagger/ReDoc UI lộ (/api-docs)", u, r.text.replace(/\s+/g, " ").slice(0, 120))
    } else if (EXTRA_PATHS.includes(p.replace(/^\//, "")) || EXTRA_PATHS.includes(p)) {
      addFinding("exposed_path", "low", `Path tuỳ biến trả 200: ${p}`, u, r.text.replace(/\s+/g, " ").slice(0, 120))
    }
  }

  const summary = { url: baseStr, finalUrl, headerFile, slow: SLOW, insecure: INSECURE, maxRedirects: MAX_REDIRECTS, userAgent: USER_AGENT, customHeaderNames: Object.keys(CUSTOM_HEADERS), cookieSet: Boolean(COOKIE), authMode: AUTH_MODE, exclude: EXCLUDE_SRC || null, pathsOnly: PATHS_ONLY, finalDelayMs: delayMs, retryAfterMs: stats.retryAfterMs, startedAt, durationMs: Date.now() - t0, status: root.status, stats: { requests: stats.requests, jsFetched: stats.jsFetched, endpoints: stats.endpoints.size, secretsFound: stats.secretsFound }, findings }
  fs.writeFileSync(OUT_JSON, JSON.stringify(summary, null, 2), "utf8")

  const order = { critical: 0, high: 1, medium: 2, low: 3, info: 4 }
  const sorted = [...findings].sort((a, b) => (order[a.severity] ?? 9) - (order[b.severity] ?? 9))
  const md = [
    "# Web probe report",
    "",
    `- target: ${baseStr}`,
    `- time: ${startedAt} (${summary.durationMs} ms)`,
    `- http status: ${root.status} | requests: ${stats.requests} | js fetched: ${stats.jsFetched} | endpoints: ${stats.endpoints.size} | secrets: ${stats.secretsFound}`,
    "",
    "| severity | id | title | evidence |",
    "|---|---|---|---|",
    ...sorted.map((f) => `| ${f.severity} | ${f.id} | ${f.title.replace(/\|/g, "/")} | ${(f.evidence || f.detail).replace(/\|/g, "/").slice(0, 110)} |`),
    "",
  ].join("\n")
  fs.writeFileSync(OUT_MD, md, "utf8")
  if (!QUIET) {
    for (const f of sorted) console.log(`[${f.severity.padEnd(6)}] ${f.id.padEnd(28)} ${f.title}`)
    console.log(`wrote ${OUT_MD} and ${OUT_JSON}`)
  }
}

main().catch((e) => { console.error(e); process.exit(1) })
