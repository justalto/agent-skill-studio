# Organic Launch Kit — AgentSkill Studio

Honest, community-respectful launch materials focused on the real developer problem AgentSkill Studio solves. **Follow each platform's self-promotion guidelines and never spam duplicate posts.**

---

## 1. Hacker News (Show HN)

**Title:**
`Show HN: AgentSkill Studio – Local-first editor & validator for SKILL.md agent skills`

**Body:**
> Hi HN,
>
> As more coding agents (Claude Code, Cursor, Codex, Gemini CLI, Copilot, OpenHands, etc.) adopted the open Agent Skills `SKILL.md` format (https://agentskills.io/specification), I kept running into the same annoying papercuts: subtle YAML frontmatter errors, folder-name mismatches, broken relative links to `references/` or `scripts/`, bloated instructions blowing the 5K-token progressive-disclosure recommendation, and accidentally pasting sensitive commands when sharing skill folders.
>
> So I built **AgentSkill Studio** — an open-source, zero-backend, local-first web studio for authoring, importing, validating, and packaging portable AI agent skills.
>
> **What it actually does:**
> - Parses `SKILL.md`, `.zip` archives, folders, or pasted Markdown strictly in the browser (never uploads files, never executes scripts)
> - Split-screen YAML/Markdown editor with line numbers, undo/redo, auto-save to IndexedDB, and DOMPurify-sanitized preview
> - Validator aligned with the `agentskills.io` spec (name rules, dir match, description/compatibility limits, broken local references, nesting hints) with click-to-jump-to-line navigation
> - Static regex-based Security Scanner flagging possible secrets (masked in UI), `curl | bash` patterns, `rm -rf`, and prompt-injection phrasing — clearly labeled as heuristic risk hints, not certification
> - Token estimator with section chart and discovery vs activation budgets
> - Test scenario planner (exports JSON / Markdown checklists — explicitly notes these are plans, not executed pass results)
> - 8 spec-valid starter templates & one-click ZIP export
>
> **Tech stack:** React 19, TypeScript, Vite, Tailwind CSS v4, js-yaml (`JSON_SCHEMA`), JSZip, marked + DOMPurify, Recharts, IndexedDB, Vitest.
>
> **Links:**
> - Live app: https://justalto.github.io/agent-skill-studio/
> - Source (MIT): https://github.com/justalto/agent-skill-studio
>
> Curious what validation rules or export formats would make this more useful for your own agent workflows! Happy to take critique on the architecture or scanner false positives/negatives.

---

## 2. Reddit (`r/LocalLLaMA`, `r/ClaudeAI`, `r/webdev`, `r/opensource` — adapt per sub rules!)

**Title:**
`I built an open-source, browser-only visual studio to create, validate, and security-scan SKILL.md packages for AI coding agents`

**Post body:**
> If you write reusable skills following the open `agentskills.io` specification, debugging frontmatter rules, broken `references/` paths, or oversized instruction files by hand gets tedious fast.
>
> I put together **AgentSkill Studio** (MIT, no account, no backend, no API key required):
> - **Local import/export:** Drop a `SKILL.md`, `.zip`, or folder; inspect the tree; export clean ZIPs preserving folder structure.
> - **Spec validator:** Checks required fields, hyphen/length rules, directory match, compatibility limits, and broken local links. Clicking an issue jumps straight to the line in the editor.
> - **Static security scanner:** Flags potential leaked keys, `curl | sh`, destructive deletions, and prompt-injection phrases (never executes imported code).
> - **Token budget view:** Shows estimated section breakdown and compares against the 5K-token progressive-disclosure guideline.
> - **Templates & test plans:** 8 ready-to-customize templates + structured test scenario export (Markdown/JSON).
>
> Live demo: https://justalto.github.io/agent-skill-studio/
> GitHub: https://github.com/justalto/agent-skill-studio
>
> Would love feedback on false positives in the security scanner or which templates to add next.

*(Note: Check each subreddit's flair/self-promo day rules before posting; engage thoughtfully in comments.)*

---

## 3. DEV Community Article Outline & Draft Intro

**Title:** `Why I Built a Local-First Validator & Studio for AI Agent Skills (SKILL.md)`
**Tags:** `opensource`, `ai`, `typescript`, `webdev`

Sections to cover:
1. **The problem with portable agent skills:** Small YAML and relative-path mistakes break skills silently across tools.
2. **Design constraints:** Local-first (IndexedDB), zero mandatory API keys, zero script execution, transparent heuristics.
3. **Architecture deep-dive:** Include the Mermaid diagram from `docs/ARCHITECTURE.md` and explain why we used `js-yaml` `JSON_SCHEMA`, `DOMPurify`, and zip-slip filtering.
4. **Screenshots & live workflow:** Embed `docs/screenshots/builder.png` and `docs/screenshots/validator.png`.
5. **What's next & how to contribute:** Link `CONTRIBUTING.md` and `good first issue` labels.

---

## 4. X (Twitter) Thread

**Tweet 1:**
> Writing portable `SKILL.md` packages for Claude Code, Cursor, Codex, or Gemini CLI?
>
> I built **AgentSkill Studio** — an open-source, zero-backend visual studio to edit, validate, security-scan, and package AI agent skills right in your browser.
>
> No account. No API key. MIT licensed.
> Live: https://justalto.github.io/agent-skill-studio/
> *(Attach `docs/demo.gif`)*

**Tweet 2:**
> What's inside v1.0:
> - Split-screen YAML/Markdown editor + sanitized preview
> - Spec validator (`agentskills.io`) with click-to-jump-to-line
> - Browser-only static security scanner (never executes scripts)
> - Token distribution chart & 5K progressive-disclosure budget
> - 8 starter templates & ZIP export

**Tweet 3:**
> Built with React 19, TypeScript, Tailwind v4, js-yaml (`JSON_SCHEMA`), JSZip, DOMPurify, IndexedDB & Vitest.
>
> Source & roadmap: https://github.com/justalto/agent-skill-studio
> If it helps your workflow, consider leaving a star or opening an issue with rules you'd like to see!

---

## 5. Product Hunt Listing

- **Name:** AgentSkill Studio
- **Tagline:** Build Better Skills. Power Smarter Agents.
- **Short description:** An open-source, local-first visual studio to create, validate, security-scan, analyze tokens, test-plan, and export portable AI agent skills (`SKILL.md`).
- **Topics:** Developer Tools, Artificial Intelligence, Open Source
- **Gallery images:** `docs/banner.jpg`, `docs/screenshots/builder.png`, `docs/screenshots/validator.png`, `docs/screenshots/security.png`, `docs/screenshots/tokens.png`

---

## 6. 60-Second Demo Video Script

| Time | Visual | Voiceover / Caption |
| --- | --- | --- |
| 0:00–0:08 | `overview.png` / live Overview | "AI coding agents now share the open `SKILL.md` format—but debugging broken YAML, missing references, and bloated prompts takes too long." |
| 0:08–0:20 | `builder.png` editing live | "AgentSkill Studio runs 100% locally in your browser. Edit YAML and Markdown side by side with syntax highlighting, undo/redo, and sanitized live preview." |
| 0:20–0:32 | `validator.png` clicking issue | "Catch spec errors—like name mismatches or missing `references/` files—and click any issue to jump right to that line." |
| 0:32–0:44 | `security.png` + `tokens.png` | "Run static security checks without ever executing imported scripts, and visualize token budgets against the 5K progressive-disclosure guideline." |
| 0:44–0:54 | `templates.png` + ZIP export | "Start from 8 ready-made templates, plan test scenarios, and export a clean portable ZIP package." |
| 0:54–1:00 | GitHub repo card | "Open source under MIT. No signup, no API key. Try it at justalto.github.io/agent-skill-studio." |

---

## 7. Honest Growth Analytics Measurement Plan

Track only real, verifiable signals over the first 90 days:

| Metric | Source | Why it matters |
| --- | --- | --- |
| GitHub Stars | GitHub Repository Insights | Genuine organic developer resonance |
| Forks | GitHub Repository Insights | Active reuse and derivative templates |
| External Issues / PRs | GitHub Issues & PRs | Real bug reports & community adoption |
| Contributors | GitHub Contributors | Health of `good first issue` onboarding |
| Releases & Downloads | GitHub Releases | Cadence of maintenance & trust |
| Referral Traffic | GitHub Insights → Traffic (14-day window) | Which channels (HN/DEV/Reddit/docs) drive real visits |
| Demo → GitHub clicks | Optional privacy-friendly analytics later (none enabled in v1.0) | Conversion from live tool users to contributors |

**Strict integrity policy:** Never buy stars, use bots, run star-exchange rings, create fake contributors, or report fabricated analytics.
