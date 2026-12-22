# Security Policy

## Local-First Security Architecture

AgentSkill Studio is a **client-side, local-first web application**:

- All uploaded `SKILL.md` files, ZIP archives, and folders are parsed strictly inside your browser.
- No files are uploaded to any remote server.
- Imported scripts and instructions are **never executed**.
- Live Markdown previews are sanitized with `DOMPurify` before rendering.
- Data persistence uses browser-local `IndexedDB`. No API keys or secrets are stored in `localStorage`.

> **Important disclaimer:** The built-in Security Scanner performs heuristic static pattern analysis. Findings represent **potential risks** to review manually—they do not guarantee that a skill is malicious or prove that a skill is completely safe.

## Supported Versions

| Version | Supported |
| ------- | --------- |
| 1.x     | Yes       |

## Reporting a Vulnerability

If you discover a security vulnerability (for example, an XSS bypass in the Markdown preview, a ZIP-slip issue in archive parsing, or an unsafe dependency):

1. **Please do not open a public GitHub issue** for unpatched security vulnerabilities.
2. Report it privately using GitHub Security Advisories (`Security` tab → `Report a vulnerability`) on this repository.
3. Include a clear description, reproduction steps, and affected browser/version.

We aim to acknowledge reports within 48 hours and provide a remediation plan promptly.
