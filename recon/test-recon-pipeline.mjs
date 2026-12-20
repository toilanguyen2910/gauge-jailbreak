#!/usr/bin/env node
// language: JavaScript (ESM), file: test-recon-pipeline.mjs, runtime: Node 18+
// Tests recon-pipeline.mjs generator: PS1 + Bash content, placeholder domain/rate, PS1 parses cleanly.
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const GEN = path.join(HERE, "recon-pipeline.mjs")
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "recon-pipe-"))
let pass = 0, fail = 0
const assert = (cond, msg) => { console.log((cond ? "PASS " : "FAIL ") + msg); cond ? pass++ : fail++ }

// PS1
const psOut = path.join(tmp, "recon.ps1")
let r = spawnSync(process.execPath, [GEN, "--domain", "shop.example.com", "--format", "ps1", "--out", psOut, "--rate", "25", "--top-ports", "500"], { encoding: "utf8" })
assert(r.status === 0 && fs.existsSync(psOut), "ps1 generated")
const ps = fs.readFileSync(psOut, "utf8")
for (const needle of ["shop.example.com", "subfinder -d", "dnsx", "httpx", "naabu", "katana", "ffuf", "-rate $Rate", "nuclei", "$Rate = 25", "$TopPorts = 500", "recon\\shop.example.com"]) {
  assert(ps.includes(needle), "ps1 contains: " + needle)
}
assert(!/certutil|mimikatz|Invoke-Expression/i.test(ps), "ps1 has no extra execution tricks")
// parse PS1 with PowerShell parser
const parse = spawnSync("powershell.exe", ["-NoLogo", "-NoProfile", "-NonInteractive", "-Command", `$t=$null;$e=$null;[System.Management.Automation.Language.Parser]::ParseFile('${psOut}',[ref]$t,[ref]$e)|Out-Null;Write-Output $e.Count`], { encoding: "utf8" })
assert(parse.status === 0 && parse.stdout.trim() === "0", "ps1 parses with 0 PowerShell errors (got " + parse.stdout.trim() + ")")

// Bash
const shOut = path.join(tmp, "recon.sh")
r = spawnSync(process.execPath, [GEN, "--domain", "shop.example.com", "--format", "bash", "--out", shOut, "--rate", "40"], { encoding: "utf8" })
assert(r.status === 0 && fs.existsSync(shOut), "bash generated")
const sh = fs.readFileSync(shOut, "utf8")
for (const needle of ["#!/usr/bin/env bash", "set -u", "subfinder -d", "naabu", "ffuf", "nuclei", "RATE=\"${RATE:-40}\"", "shop.example.com"]) {
  assert(sh.includes(needle), "bash contains: " + needle)
}
// default: optional steps stay commented
assert(!/\nStep "screenshots"; gowitness/.test(ps), "ps1 default keeps screenshots commented")
assert(!/\nwpscan --url/.test(ps), "ps1 default keeps wpscan commented")
assert(!/\nstep "screenshots"; gowitness/.test(sh), "bash default keeps screenshots commented")
assert(!/\nwpscan --url/.test(sh), "bash default keeps wpscan commented")

// flags --include-screens --include-wpscan enable the steps
const psFlags = path.join(tmp, "recon-flags.ps1")
r = spawnSync(process.execPath, [GEN, "--domain", "shop.example.com", "--format", "ps1", "--include-screens", "--include-wpscan", "--out", psFlags], { encoding: "utf8" })
const psf = fs.readFileSync(psFlags, "utf8")
assert(r.status === 0 && /\nStep "screenshots"; gowitness/.test(psf), "ps1 --include-screens emits active gowitness step")
assert(/\nwpscan --url "https:\/\/\$Domain" --enumerate/.test(psf), "ps1 --include-wpscan emits active wpscan step")
const shFlags = path.join(tmp, "recon-flags.sh")
r = spawnSync(process.execPath, [GEN, "--domain", "shop.example.com", "--format", "bash", "--include-screens", "--include-wpscan", "--out", shFlags], { encoding: "utf8" })
const shf = fs.readFileSync(shFlags, "utf8")
assert(r.status === 0 && /\nstep "screenshots"; gowitness/.test(shf), "bash --include-screens emits active gowitness step")
assert(/\nwpscan --url "https:\/\/\$DOMAIN" --enumerate/.test(shf), "bash --include-wpscan emits active wpscan step")
// PS1 with flags still parses
const parse2 = spawnSync("powershell.exe", ["-NoLogo", "-NoProfile", "-NonInteractive", "-Command", `$t=$null;$e=$null;[System.Management.Automation.Language.Parser]::ParseFile('${psFlags}',[ref]$t,[ref]$e)|Out-Null;Write-Output $e.Count`], { encoding: "utf8" })
assert(parse2.status === 0 && parse2.stdout.trim() === "0", "ps1 with flags parses with 0 PowerShell errors (got " + parse2.stdout.trim() + ")")

// invalid domain rejected
r = spawnSync(process.execPath, [GEN, "--domain", "not a domain"], { encoding: "utf8" })
assert(r.status === 1, "invalid domain rejected (exit 1)")

console.log(`recon-pipeline tests: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
