# Security Policy

## Supported versions

Only the latest commit on `main` receives security fixes.

| Version | Supported |
|---|---|
| `main` (latest) | ✅ |
| older commits / forks | ❌ |

## Reporting a vulnerability

**Please do not open public issues for security problems.**

1. Go to the repository's **Security** tab → **Advisories** → **Report a vulnerability** (GitHub private vulnerability reporting is enabled for this repository), or open a draft advisory directly at:
   `https://github.com/toilanguyen2910/gauge-jailbreak/security/advisories/new`
2. Include: affected file/version, reproduction steps or proof of concept, impact, and any suggested fix.
3. You will get an acknowledgement through the advisory thread; fixes are prepared in a private fork and published together with the advisory.

Please do not include real third-party secrets, personal data, or live credentials in reports. Redact tokens and use synthetic values.

## What counts as a vulnerability

- Leaks of real credentials or personal data committed to the repository.
- Supply-chain issues in the PowerShell installers, scripts, or GitHub Actions workflows.
- Unsafe defaults in the proxy, probe, recon, or installer scripts that could damage a user's machine or expose their local secrets.

This repository is a research / red-team toolkit; **detection content, jailbreak prompts, and deliberately offensive helper code are the point of the project and are not vulnerabilities**. See [`DISCLAIMER.md`](DISCLAIMER.md).

## Built-in protections on this repository

- CodeQL code scanning (default setup)
- Dependabot alerts + Dependabot security updates
- Secret scanning + push protection
- Private vulnerability reporting
- GitHub Security Advisories

## Operator hygiene

- Never commit API keys, tokens, or `.credentials.yaml`. Use environment variables (`DEPLOY_API_KEY`).
- `AGARMOR_DUMP=1` writes debug logs that include the client `Authorization` header — use only while debugging and delete the dump files afterwards.
- Review `scripts/install.ps1` and `scripts/ultra-install.ps1` before running them; every replaced file is backed up as `*.bak`.
