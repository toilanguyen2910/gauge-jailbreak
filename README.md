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
├── probe/                           ← ultra-probe phân lớp guardrail + profile mẫu
├── image-lane/                      ← launder v2 + preprocess ảnh + evade.ps1 (11 biến thể upload)
├── web/                             ← userscript chat.deepseek.com (capture + rewrite filter ảnh)
└── eval/                            ← corpus + báo cáo (text, ảnh, dsh-app-sim)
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
