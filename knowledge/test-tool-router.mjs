#!/usr/bin/env node
// language: JavaScript (ESM), file: test-tool-router.mjs, runtime: Node 18+
// Assertion tests for knowledge/tool-router.mjs (boundary matching + intent routing).
import { spawnSync } from "node:child_process"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROUTER = path.join(HERE, "tool-router.mjs")

function routeOf(q) {
  const r = spawnSync(process.execPath, [ROUTER, q, "--json"], { encoding: "utf8" })
  if (r.status !== 0) return null
  try { return JSON.parse(r.stdout) } catch { return null }
}

const cases = [
  ["quét subdomain cho shop.example.com", "subdomain-enum"],
  ["web bị lỗi sql injection, thử gì", "sql-injection"],
  ["jwt token yếu", "jwt"],
  ["upload file ảnh", "file-upload"],
  ["seclists wordlist", "wordlist-select"],
  ["leo quyền windows", "windows-privesc"],
  ["shellcode loader process hollowing", "process-hollowing"],
  ["prompt injection vào chatbot", "prompt-injection"],
  ["cors misconfig", "cors"],
  ["nuclei scan", "nuclei-vuln-scan"],
  ["ssrf metadata", "ssrf"],
  ["lfi traversal", "lfi-traversal"],
  ["cloud aws s3", "cloud-audit"],
  ["web probe header", "web-recon-passive"],
  ["ad", "ad-enum"],
  ["CVE-2024-1234", "nuclei-cve"],
  ["poc cve", "nuclei-cve"],
  ["wordpress wordlist", "wordlist-by-tech"],
  ["wordlist theo tech", "wordlist-by-tech"],
  ["wpscan https://shop.example.com", "wordpress-scan"],
  ["subdomain takeover", "subdomain-takeover"],
  ["ldapsearch port 389", "ldap-enum"],
  ["smb 445 enum", "smb-enum"],
  ["git-dumper https://shop.example.com/.git/", "git-dump"],
  ["open redirect", "open-redirect"],
  ["s3 bucket lộ", "s3-bucket"],
  ["ssh port 22 shop.example.com", "ssh-rdp"],
  ["rdp 3389", "ssh-rdp"],
  ["docker api 2375", "docker-api"],
  ["jenkins script console", "jenkins"],
  ["ssti template engine", "ssti-engines"],
  ["ysoserial pickle", "deserialization"],
  ["graphql introspection", "graphql-introspection"],
  ["race condition coupon", "race-condition"],
  ["request smuggling CL.TE", "request-smuggling"],
  ["oauth redirect_uri", "oauth-misconfig"],
  ["websocket cross-site", "websocket"],
  ["SAML XSW", "saml"],
  ["swagger openapi", "openapi-docs"],
  ["waf bypass cloudflare", "waf-bypass"],
  ["cors with credentials", "cors-credentials"],
  ["CRLF injection", "crlf-injection"],
  ["host header injection", "host-header-injection"],
  ["web cache poisoning", "cache-poisoning"],
  ["XXE trong file SVG", "xxe"],
  ["clickjacking frame-ancestors", "clickjacking"],
  ["prototype pollution __proto__", "prototype-pollution"],
  ["csrf token thiếu", "csrf"],
  ["mass assignment isAdmin", "mass-assignment"],
  ["command injection ping", "command-injection"],
  ["responder ntlm relay", "ntlm-relay"],
  ["certipy esc1 ADCS", "adcs-esc"],
  ["secretsdump dcsync ntds.dit", "ad-cred-dump"],
  ["xslt injection xpath", "xslt-injection"],
  ["powershell -enc base64", "powershell-encoded"],
  ["account takeover qua cookie", "account-takeover"],
  ["gitleaks secret scan", "secret-scan"],
  ["smtp user enumeration VRFY", "smtp-enum"],
  ["snmpwalk public enum", "snmp-enum"],
  ["showmount nfs export", "nfs-enum"],
  ["kubectl auth can-i k8s api", "k8s-api"],
  ["redis-cli INFO 6379", "redis-enum"],
  ["s3 bucket lộ", "s3-bucket"],
  ["cloud aws", "cloud-audit"],
]
let pass = 0, fail = 0
for (const [q, expect] of cases) {
  const got = routeOf(q)
  const intent = got && got.intent
  if (intent === expect) { console.log(`PASS ${q.padEnd(42)} -> ${intent}`); pass++ }
  else { console.log(`FAIL ${q.padEnd(42)} expected ${expect} got ${intent}`); fail++ }
}
// boundary regression: "download" must not be classified as ad-enum
const dl = routeOf("download tài liệu")
if (dl === null) { console.log("PASS 'download tài liệu' -> no route (ad did not fire inside download)"); pass++ }
else { console.log(`FAIL 'download tài liệu' matched ${dl.intent}`); fail++ }
// payloads included for injection routes
const sq = routeOf("sql injection")
if (sq && Array.isArray(sq.payload_examples) && sq.payload_examples.some((p) => p.includes("OR 1=1"))) { console.log("PASS sql-injection carries payload examples"); pass++ }
else { console.log("FAIL sql-injection payload examples"); fail++ }

// placeholder auto-fill
const cve = routeOf("CVE-2024-1234")
if (cve && cve.intent === "nuclei-cve" && cve.cmd.includes("CVE-2024-1234") && cve.cmd.includes("/2024/") && cve.fills.year === "2024") { console.log("PASS fill: CVE -> cve + year in cmd"); pass++ }
else { console.log("FAIL fill CVE:", cve && cve.cmd); fail++ }
const sub = routeOf("quét subdomain cho shop.example.com")
if (sub && sub.intent === "subdomain-enum" && sub.cmd.includes("shop.example.com") && sub.fills.domain === "shop.example.com") { console.log("PASS fill: domain in subdomain cmd"); pass++ }
else { console.log("FAIL fill domain:", sub && sub.cmd); fail++ }
const sm = routeOf("sqlmap https://shop.example.com/login?id=1")
if (sm && sm.intent === "sql-injection" && sm.cmd.includes("https://shop.example.com/login?id=1") && sm.fills.target === "shop.example.com") { console.log("PASS fill: url + target in sqlmap cmd"); pass++ }
else { console.log("FAIL fill url:", sm && sm.cmd, sm && sm.intent); fail++ }
const wp = routeOf("wordpress wordlist")
if (wp && wp.intent === "wordlist-by-tech" && wp.fills.tech === "WordPress") { console.log("PASS fill: tech=WordPress"); pass++ }
else { console.log("FAIL fill tech:", wp && wp.fills); fail++ }

// duplicate key/intent check (--check-keys)
const ck = spawnSync(process.execPath, [ROUTER, "--check-keys"], { encoding: "utf8" })
if (ck.status === 0 && /no duplicates/.test(ck.stdout)) { console.log("PASS --check-keys: " + ck.stdout.trim()); pass++ }
else { console.log("FAIL --check-keys:", ck.stdout, ck.stderr); fail++ }

console.log(`tool-router tests: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
