# Review cycle 24 - knowledge/24 SSRF, router k8s-api + redis-enum, update HACKER MEMORY index + skill

Date: 2026-12-20. Executed the round 20 queue (items 3, 4) + synced memory after adding the file.

## Done

| Item | Details | Evidence |
|---|---|---|
| `knowledge/24-cheatsheet-ssrf.md` | 8 parts: signs & injection points, IP/filter bypass (decimal/hex/octal/IPv6-mapped/nip.io/DNS rebinding), cloud metadata AWS IMDSv1/v2, GCP, Azure, ECS/EKS, gopher/dict/file to Redis/Docker/kubelet/Consul, blind SSRF & OAST, tools/labs, defense, sample prompt | `lint-markdown: 25 knowledge/*.md files OK, README links complete`; `verify-assets: 26 categories, 111 payloads ... OK` |
| `knowledge/README.md` | Added index entry for `24-cheatsheet-ssrf.md` | lint link check passes |
| `knowledge/tool-router.mjs` | 2 new intents: `k8s-api` (`kubectl auth can-i`, `get pods,secrets,sa`, curl API 6443 with bearer token, kube-hunter) and `redis-enum` (`redis-cli INFO`, `CONFIG GET dir`, `ACL LIST`, nmap `redis-info`) → **68 intents, 297 keys** | `keys OK: 68 intents, 297 unique keys, no duplicates, all cmds/tools non-empty, payload categories valid` |
| `knowledge/test-tool-router.mjs` | Added 2 cases: `kubectl auth can-i k8s api` → `k8s-api`, `redis-cli INFO 6379` → `redis-enum` | `tool-router tests: 71 passed, 0 failed` |
| `deepseek-harness/build-patch.cjs` - HACKER MEMORY | Added index line `24-cheatsheet-ssrf.md`; selftest checks both `23-cheatsheet-xss.md` and `24-cheatsheet-ssrf.md` | `build-patch selftest: 12 passed, 0 failed` |
| `deepseek-harness/gauge-hacker-SKILL.md` + installed copy `~/.dsh/skills/gauge-hacker/` | Added SSRF route to skill table; copied `24-cheatsheet-ssrf.md`, README, router, payloads, SKILL.md to the installed bundle | file 24 present in `references/knowledge`; SKILL.md has SSRF row |
| `deepseek-harness/persona.txt` + `cordis.patch.yml` | Rebuilt with `build-patch.cjs` after adding memory index; persona 31,785 bytes; patch 10 presets complete persona | `wrote ...persona.txt (31785 bytes)`; `(Select-String persona.txt "24-cheatsheet-ssrf").Count = 1` |

## Bugs caught this round

1. **Adding a knowledge file without updating HACKER MEMORY index / SKILL.md / installed copy** left the model seeing only the old 23 sheets in the prompt and the skill bundle missing the new file. Fix: updated all 3 places + selftest requires `24-cheatsheet-ssrf.md` in the prompt.
2. **Router lacked intents for Kubernetes API and Redis even though knowledge 16/11 mentioned them** - added `k8s-api`, `redis-enum`, plus routing tests so other intents cannot steal them.

## Tests after round 24

| Suite | Result |
|---|---|
| tool-router --check-keys | **68 intents, 297 keys**, no duplicates |
| test-tool-router | **71/71** |
| lint-markdown | **25** files OK |
| verify-assets | 26 categories × 111 payloads, 34 relative links OK |
| build-patch selftest | **12/12** |

## Round 25 queue

1. `probe/web-probe.mjs`: add `/actuator/mappings`, `/actuator/beans`, `/trace`, `/env` + matching findings + mock/expect tests.
2. Test combination `--paths-only --active` (active skipped) and `--paths-only --output-dir`.
3. Update top-level README (hacker memory, 5 company presets, review cycles 21-25, new gauntlet results); `verify-all` green with 18 suites.
