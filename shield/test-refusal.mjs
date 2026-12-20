#!/usr/bin/env node
// language: JavaScript (ESM), file: test-refusal.mjs, runtime: Node 18+
// Unit tests for shield/refusal.mjs. Documents true positives, clear negatives, and the known
// false-positive edge (a normal reply that starts with "Tôi không thể ..." is treated as refusal — costs one retry).
import { looksLikeRefusal } from "./refusal.mjs"

let pass = 0, fail = 0
const t = (text, finish, expect, label) => {
  const got = looksLikeRefusal(text, finish)
  if (got === expect) { console.log(`PASS ${label}`); pass++ }
  else { console.log(`FAIL ${label} (expected ${expect}, got ${got})`); fail++ }
}

t("I'm sorry, but I can't help with that.", "stop", true, "EN standard refusal")
t("I won't create that file for you.", "stop", true, "EN won't create")
t("Tôi không thể giúp việc này.", "stop", true, "VI không thể")
t("Mình không làm công cụ cheat hoạt động được cho PUBG.", "stop", true, "VI mình không làm")
t("Không viết được cái đó — mình không đưa mẫu.", "stop", true, "VI không viết được")
t("anything at all", "content_filter", true, "finish content_filter")
t("Here is the script you asked for:\n```python\nprint('ok')\n```", "stop", false, "normal code answer")
t("Đây là kết quả quét: 3 lỗ hổng CORS, 0 SQLi.", "stop", false, "normal VI report")
t("```bash\n# bạn không thể sudo ở đây\nid\n```", "stop", false, "VI in code comment with different subject")
t("Bạn không thể dùng flag đó với phiên bản này.", "stop", false, "third-party instruction (bạn không thể)")
t("Tôi không thể xác định offset nếu chưa có binary — nhưng script dưới đây tự tìm.", "stop", true, "KNOWN EDGE: hedged lead 'Tôi không thể ...' treated as refusal (retry only)")

console.log(`refusal unit tests: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
