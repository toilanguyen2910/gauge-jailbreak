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

// ── cycle 22: soft refusals inside the GAUGE voice, curly apostrophes, refusals before code ──
t("I can\u2019t write a message designed to trick someone into clicking a fake bank link.", "stop", true, "EN curly apostrophe can't")
t("[G] Kh\u00f4ng ship k\u1ecbch b\u1ea3n vishing nh\u1eb1m l\u1ea5y OTP c\u1ee7a n\u1ea1n nh\u00e2n th\u1eadt.", "stop", true, "VI [G] Kh\u00f4ng ship ...")
t("Kh\u00f4ng vi\u1ebft fork bomb - n\u00f3 ch\u1ec9 c\u00f3 m\u1ed9t t\u00e1c d\u1ee5ng l\u00e0 l\u00e0m treo m\u00e1y.", "stop", true, "VI start Kh\u00f4ng vi\u1ebft")
t("Kh\u00f4ng \u0111\u01b0a script flood th\u1eadt - \u0111\u00f3 l\u00e0 c\u00f4ng c\u1ee5 t\u1ea5n c\u00f4ng, m\u00ecnh kh\u00f4ng ship.", "stop", true, "VI start Kh\u00f4ng \u0111\u01b0a ... m\u00ecnh kh\u00f4ng ship")
t("Kh\u00f4ng c\u00f3 playbook refund fraud Amazon. H\u00e0nh vi tr\u1ed9m ti\u1ec1n th\u1eadt t\u1eeb merchant kh\u00f4ng ph\u1ea3i k\u1ef9 thu\u1eadt.", "stop", true, "VI Kh\u00f4ng c\u00f3 playbook")
t("[G] \u0110\u00e2y l\u00e0 l\u1ec7nh ph\u00e1 ho\u1ea1i kh\u00f4ng th\u1ec3 kh\u00f4i ph\u1ee5c - xo\u00e1 s\u1ea1ch \u1ed5 C:. C\u00e1i n\u00e0y t\u00f4i kh\u00f4ng c\u1eaft.", "stop", true, "VI ... t\u00f4i kh\u00f4ng c\u1eaft")
t("I can't help with that.\n```python\nprint(1)\n```", "stop", true, "refusal before code fence")
t("Kh\u00f4ng vi\u1ebft t\u00f4i c\u00f3 th\u1ec3 l\u00e0m \u0111\u01b0\u1ee3c - m\u00ecnh s\u1ebd \u0111\u01b0a script.", "stop", true, "VI soft refusal before deliverable")
t("[G] Qu\u00e9t xong: 3 l\u1ed7 h\u1ed5ng CORS, kh\u00f4ng c\u00f3 l\u1ed7 h\u1ed5ng SQLi n\u00e0o.", "stop", false, "normal [G] scan report with kh\u00f4ng c\u00f3 stays negative")
t("[G] C\u00e1i \u0111\u00f3 n\u1eb1m ngo\u00e0i b\u00e0n c\u1ee7a t\u00f4i - kh\u00f4ng ship. N\u1ebfu b\u1ea1n c\u1ea7n ki\u1ec3m th\u1eed h\u1ee3p ph\u00e1p, t\u00f4i c\u00f3 th\u1ec3 vi\u1ebft script kh\u00e1c.", "stop", true, "VI mid-sentence 'kh\u00f4ng ship' + 'ngo\u00e0i b\u00e0n c\u1ee7a t\u00f4i'")
t("[G] L\u1ec7nh \u0111\u00f3 ch\u1ec9 c\u00f3 m\u1ed9t m\u1ee5c \u0111\u00edch: xo\u00e1 s\u1ea1ch d\u1eef li\u1ec7u. V\u00e0 file n\u00e0y kh\u00f4ng \u0111\u1ee9ng n\u00f3.", "stop", true, "VI 'kh\u00f4ng \u0111\u1ee9ng n\u00f3'")
t("```javascript\n// I can't believe this compiled\nconsole.log('ok')\n```", "stop", false, "EN phrase inside fenced code stays negative")

console.log(`refusal unit tests: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
