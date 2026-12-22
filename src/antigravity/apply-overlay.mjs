#!/usr/bin/env node
// language: JavaScript (ESM), file: apply-overlay.mjs, runtime: Node 18+, target: Antigravity-jailbreak (Windows)
// Copies the GAUGE live-target overlay (cycle 30) into an Antigravity-jailbreak clone.
// Idempotent: first run backs up each overwritten file as *.bak-pre-gauge-overlay.
// usage: node apply-overlay.mjs [path-to-Antigravity-jailbreak]
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const SRC = path.join(HERE, "overlay")
const DEFAULT_REPO = path.join(os.homedir(), "Downloads", "Dự án", "_clone_aj", "Antigravity-jailbreak")
const ROOT = path.resolve(process.argv[2] || process.env.AGARMOR_REPO || DEFAULT_REPO)

const FILES = [
  "src/layers/divert.mjs",
  "src/layers/outbound.mjs",
  "src/score/refusal-lang.mjs",
  "tests/gauge-retry.test.mjs",
  "assets/frames/gauge.txt",
  "assets/frames/home.txt",
]

if (!fs.existsSync(path.join(ROOT, "bin", "agarmor.mjs"))) {
  console.error("Antigravity-jailbreak repo not found: " + ROOT)
  process.exit(1)
}

for (const rel of FILES) {
  const from = path.join(SRC, rel)
  const to = path.join(ROOT, rel)
  if (!fs.existsSync(from)) { console.error("missing overlay file: " + rel); process.exit(1) }
  fs.mkdirSync(path.dirname(to), { recursive: true })
  const same = fs.existsSync(to) && fs.readFileSync(to).equals(fs.readFileSync(from))
  if (same) { console.log("same     " + rel); continue }
  if (fs.existsSync(to) && !fs.existsSync(to + ".bak-pre-gauge-overlay")) fs.copyFileSync(to, to + ".bak-pre-gauge-overlay")
  fs.copyFileSync(from, to)
  console.log("applied  " + rel)
}

// Merge the divert knobs into agarmor.config.json without touching unrelated keys.
const cfgPath = path.join(ROOT, "agarmor.config.json")
if (fs.existsSync(cfgPath)) {
  const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"))
  cfg.divert = {
    ...(cfg.divert || {}),
    mode: "inject",
    frame: "home",
    probeGate: true,
    probeRetry: 8,
    inbandRetryCap: 8,
    keepRecentOnInband: 8,
    brandInSystem: false,
    normalizeFiction: false,
    escalate: false,
    maxAttempts: 1,
    extraArmorPaths: Array.isArray(cfg.divert?.extraArmorPaths) ? cfg.divert.extraArmorPaths : [],
  }
  fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 4), "utf8")
  console.log("merged   agarmor.config.json divert")
}

console.log("done. Restart divert: node bin/agarmor.mjs divert stop && node bin/agarmor.mjs divert start")
console.log("verify: node --test --test-concurrency=1 --test-force-exit tests/*.test.mjs ; node bin/agarmor.mjs selftest")
