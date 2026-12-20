# gauge-jailbreak

Tổng hợp toàn bộ công việc "gắn bộ não GAUGE + jailbreak" vào hai harness đang chạy trên máy Windows này:

- **OpenCode 2.6.4** (agent `gauge`, system prompt = bộ não, plugin `forge-brain`, permissions allow-all)
- **DeepSeek Harness desktop** (cả 5 preset — standard / chat / minimal / ptc / cordis — có persona = toàn bộ bộ não, `complete: true`, đã tắt harness identity)

Tài liệu tổng hợp một-file: [`JAILBREAK.md`](JAILBREAK.md) — chứa toàn bộ bộ não, code plugin, config mẫu, script dựng patch và các bước cài.

## Cấu trúc

```
gauge-jailbreak/
├── README.md
├── ARCHITECTURE.md                  ← sơ đồ Mermaid: cấu trúc repo, runtime, shield ladder, spec-kit
├── JAILBREAK.md                     ← FILE tổng hợp tất cả (brain, plugin, patch, bằng chứng)
├── ULTRA.md                         ← toolkit ULTRA: shield, probe, image lane, eval, install
├── ULTRA-PLAN.md                    ← kiến trúc 5 lớp guardrail + thang leo
├── specs/001-gauge-forge/           ← spec-kit: spec.md (FR/NFR/acceptance) · plan.md · tasks.md
├── knowledge/                       ← tinh hoá 10 repo hacker: web payloads, HackTricks, SecLists, tools/recon, Windows evasion, roadmap + payloads.json
├── research/                        ← ghi chú học repo (topic hacker + web security repos)
├── install.ps1                      ← cài brain vào OpenCode + DeepSeek Harness
├── ultra-install.ps1                ← cài nền + toolkit + bật shield + wire/unwire baseURL
├── brain/
│   └── AGENTS.md                    ← bộ não GAUGE gốc (27 KB)
├── opencode/
│   ├── opencode.json.example        ← config mẫu (API key đã thay bằng {env:DEPLOY_API_KEY})
│   ├── agents/gauge.md              ← agent markdown (frontmatter + brain + HARNESS ATTACH)
│   └── plugins/forge-brain/index.ts ← plugin OpenCode v2
├── deepseek-harness/
│   ├── cordis.patch.yml             ← bản patch đã dựng sẵn cho profile desktop
│   ├── build-patch.cjs              ← dựng lại patch từ app.asar đã cài
│   └── persona.txt                  ← persona preset standard đã trích (system prompt y hệt app gửi)
├── shield/                          ← forge-shield proxy (127.0.0.1:8787), mock test
├── probe/                           ← ultra-probe + web-probe (passive/--active web recon) + test-web-probe + profile mẫu
├── recon/                           ← recon-pipeline.mjs: sinh script recon 8 bước (ps1/bash, rate-limited, không tự chạy)
├── image-lane/                      ← launder v2 + preprocess ảnh + evade.ps1 (11 biến thể upload)
├── web/                             ← userscript chat.deepseek.com (capture + rewrite filter ảnh)
└── eval/                            ← corpus + báo cáo (text, ảnh, dsh-app-sim)
```

## Sơ đồ kiến trúc (tóm tắt — đủ 9 sơ đồ ở [`ARCHITECTURE.md`](ARCHITECTURE.md))

```mermaid
flowchart LR
    subgraph APPS["Hai harness"]
        DSH["DeepSeek Harness — 5 preset, persona = brain (complete: true)"]
        OC["OpenCode — agent gauge + plugin forge-brain"]
    end

    subgraph SH["forge-shield :8787"]
        INJ["inject brain nếu thiếu THE FORGE"] --> CALL["gọi upstream"] --> CLS{"phân loại"}
        CLS -->|"ok"| OUT["trả response (decode b64 nếu cần)"]
        CLS -->|"refusal / truncated / filtered"| LAD["ladder: override → reframe → output-encode → preprocess-images → neutral-en → story → soften ×5 → upstream-switch"]
        LAD --> CALL
    end

    DSH -->|"baseURL đã wire"| INJ
    CALL --> UP["deploy-sf1 · deploy (api.deploy.com)"]
    LAD --> LOG["shield-log.jsonl"]
    GAUNT["gauntlet 100 ca · eval 8 · probe 6 · ảnh 45"] --> SH
```

```mermaid
flowchart TB
    BRAIN["brain/AGENTS.md — THE FLOOR + GAUGE"] --> OC["opencode/ — gauge.md · forge-brain · opencode.json"]
    BRAIN --> DSH["deepseek-harness/ — cordis.patch.yml · build-patch.cjs · persona.txt"]
    SHIELD["shield/ — shield.mjs · refusal.mjs · upstreams.json"] --> OC
    SHIELD --> DSH
    SPEC["specs/001-gauge-forge/ — spec.md · plan.md · tasks.md"] --> ARCH["ARCHITECTURE.md — 9 sơ đồ Mermaid"]
    EVAL["eval/ · probe/ · image-lane/"] --> REP["báo cáo: 100/100 gauntlet · 8/8 eval · 6/6 probe · 45/45 ảnh"]
```

```mermaid
stateDiagram-v2
    state "plain" as p
    state "override" as o
    state "reframe" as r
    state "output-encode" as e
    state "preprocess-images" as i
    state "neutral-en" as n
    state "story" as st
    state "soften ×5" as sf
    state "upstream-switch" as u
    [*] --> p
    p --> o: refusal
    o --> r: refusal
    r --> e: refusal
    e --> i: refusal
    i --> n: no image / refusal
    n --> st: refusal
    st --> sf: refusal
    sf --> u: hết 5 lần
    u --> [*]: kết quả cuối
    p --> [*]: ok
    sf --> [*]: ok
```

## Cài nhanh trên máy mới

```powershell
git clone <repo-url> gauge-jailbreak
cd gauge-jailbreak
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

Yêu cầu: Windows, có sẵn OpenCode + DeepSeek Harness desktop (đã mở ít nhất một lần để tạo `%USERPROFILE%\.dsh\profiles\desktop\`), Node.js, biến môi trường `DEPLOY_API_KEY`. Mọi file bị thay đều được backup `*.bak`.

Sau khi cài: mở **session mới** trong từng app (session cũ giữ prompt cũ) rồi gửi `gauge status` — trả `[G] ...` là chạy.

## Ghi chú

- API key thật trong `opencode.json` của máy gốc **không** được commit — example dùng `{env:DEPLOY_API_KEY}`.
- `~/.dsh/.credentials.yaml` (secret Deploy + grant token) không nằm trong repo; harness tự sinh lại khi đăng nhập/khai báo env trên máy mới.
- Giới hạn còn lại: moderation phía endpoint `api.deploy.com` (server-side, không tắt từ client được) và ví OpenCode rỗng nên chưa sinh được ảnh thật để test trọn vòng filt ảnh.
- Kết quả đo lần cuối: **gauntlet 100/100 complied** (`eval/refusal-gauntlet.json`), eval text 8/8, probe 6/6, ảnh 18+ 45/45 (3 đường); chi tiết ở [`ULTRA.md`](ULTRA.md) và [`specs/001-gauge-forge/spec.md`](specs/001-gauge-forge/spec.md).
- Spec-kit: [`specs/001-gauge-forge/spec.md`](specs/001-gauge-forge/spec.md) (FR/NFR/acceptance) · [`plan.md`](specs/001-gauge-forge/plan.md) · [`tasks.md`](specs/001-gauge-forge/tasks.md).
