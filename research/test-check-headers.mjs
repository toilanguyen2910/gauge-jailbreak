#!/usr/bin/env node
// language: JavaScript (ESM), file: test-check-headers.mjs, runtime: Node 18+
// Offline tests for check-headers.mjs: detects a missing header, accepts shebang + header on line 2,
// fails on an empty directory, and passes on the real repo.
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const CHECKER = path.join(HERE, "..", "check-headers.mjs")
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "check-headers-"))
let pass = 0
let fail = 0
const assert = (cond, msg) => { console.log((cond ? "PASS " : "FAIL ") + msg); cond ? pass++ : fail++ }
const run = (dir) => spawnSync(process.execPath, [CHECKER, ...(dir ? [dir] : [])], { encoding: "utf8" })

// 1) directory with one good file (line 1 header) and one shebang file (header line 2)
fs.mkdirSync(path.join(tmp, "good"), { recursive: true })
fs.writeFileSync(path.join(tmp, "good", "a.mjs"), "// language: JavaScript (ESM)\nexport const a = 1\n", "utf8")
fs.writeFileSync(path.join(tmp, "good", "b.mjs"), "#!/usr/bin/env node\n// language: JavaScript (ESM)\nconsole.log(1)\n", "utf8")
let r = run(path.join(tmp, "good"))
assert(r.status === 0 && /2 \.mjs files have \/\/ language: header/.test(r.stdout), "good dir with shebang file passes")

// 2) directory with a file missing the header -> exit 1 and names the file
fs.mkdirSync(path.join(tmp, "bad"), { recursive: true })
fs.writeFileSync(path.join(tmp, "bad", "bad.mjs"), "console.log('no header')\n", "utf8")
r = run(path.join(tmp, "bad"))
assert(r.status === 1 && /missing "\/\/ language:" header: bad\.mjs/.test(r.stderr), "missing header is reported with filename")

// 3) empty dir and missing dir both fail loudly
fs.mkdirSync(path.join(tmp, "empty"), { recursive: true })
r = run(path.join(tmp, "empty"))
assert(r.status === 1 && /no \.mjs files/.test(r.stderr), "empty directory fails")
r = run(path.join(tmp, "nope"))
assert(r.status === 1 && /directory not found/.test(r.stderr), "missing directory fails")

// 4) real repo passes
r = run()
assert(r.status === 0 && /\.mjs files have \/\/ language: header/.test(r.stdout), "real repo passes: " + r.stdout.trim())

fs.rmSync(tmp, { recursive: true, force: true })
console.log(`check-headers tests: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
