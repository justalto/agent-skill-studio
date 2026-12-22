<p align="center">
  <img src="docs/banner.jpg" alt="AgentSkill Studio — Build Better Skills. Power Smarter Agents." width="100%" />
</p>

<h1 align="center">AgentSkill Studio</h1>

<p align="center">
  <strong>Build Better Skills. Power Smarter Agents.</strong><br />
  An open-source, local-first visual studio to create, import, edit, validate, security-scan, analyze tokens, test-plan, and export portable <code>SKILL.md</code> packages for AI coding agents.
</p>

<p align="center">
  <a href="https://justalto.github.io/agent-skill-studio/"><img src="https://img.shields.io/badge/Live_Demo-Launch_Studio-0ea5e9?style=flat-square" alt="Live Demo" /></a>
  <a href="https://github.com/justalto/agent-skill-studio/actions/workflows/ci.yml"><img src="https://github.com/justalto/agent-skill-studio/actions/workflows/ci.yml/badge.svg" alt="CI Status" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-10b981?style=flat-square" alt="MIT License" /></a>
  <a href="https://agentskills.io/specification"><img src="https://img.shields.io/badge/Spec-agentskills.io-f4f4f5?style=flat-square&labelColor=18181b" alt="Agent Skills Specification" /></a>
  <img src="https://img.shields.io/badge/Local--First-No_API_Key_Required-38bdf8?style=flat-square" alt="Local-First" />
</p>

<p align="center">
  <a href="https://justalto.github.io/agent-skill-studio/"><strong>Live App</strong></a> ·
  <a href="docs/GETTING_STARTED.md"><strong>Getting Started</strong></a> ·
  <a href="docs/ARCHITECTURE.md"><strong>Architecture</strong></a> ·
  <a href="docs/ROADMAP.md"><strong>Roadmap</strong></a> ·
  <a href="CONTRIBUTING.md"><strong>Contributing</strong></a>
</p>

---

## Why AgentSkill Studio?

Modern AI coding agents—including Claude Code, Cursor, ChatGPT & Codex, Gemini CLI, GitHub Copilot, VS Code, OpenCode, Roo Code, Goose, Kiro, and OpenHands—adopt the open **[Agent Skills specification](https://agentskills.io/specification)** (`SKILL.md` + optional `scripts/`, `references/`, `assets/`).

Authoring portable skills by hand leads to avoidable errors: invalid YAML frontmatter, mismatched folder names, broken relative links, bloated instruction files exceeding progressive-disclosure budgets, and accidentally bundling secrets or risky commands.

**AgentSkill Studio** solves this in a fast, zero-backend **AI agent skills builder** and **SKILL.md editor** that runs entirely in your browser:

- **No mandatory registration** — open and build immediately.
- **No mandatory API key** — every validator, scanner, parser, and exporter works offline.
- **No backend uploads** — uploaded `.md`, `.zip`, and folder packages are parsed strictly locally and stored in `IndexedDB`.
- **Zero script execution** — imported scripts are statically inspected only, never executed.

---

## Live Demo

Launch the production app hosted on GitHub Pages:

**[https://justalto.github.io/agent-skill-studio/](https://justalto.github.io/agent-skill-studio/)**

<p align="center">
  <img src="docs/demo.gif" alt="AgentSkill Studio animated walkthrough" width="100%" />
</p>

---

## Feature Highlights

| Capability | What It Does |
| --- | --- |
| **Visual Skill Builder** | Split-screen syntax-highlighted YAML/Markdown editor with line numbers, `DOMPurify`-sanitized live preview, metadata form, multi-file drawer (`scripts/`, `references/`, `assets/`), undo/redo, auto-save, copy, and export. |
| **Local Skill Importer** | Drag-and-drop `SKILL.md`, `.zip` archives, local folder import, or pasted Markdown. Inspects directory trees, warns on structural gaps, blocks zip-slip paths, and never silently discards unsupported files. |
| **Agent Skills Validator** | Real spec checks aligned with `agentskills.io/specification`: frontmatter syntax, `name` format/length/directory match, `description` and `compatibility` limits, `metadata` map typing, `allowed-tools` hints, empty bodies, 500-line budget, and broken local references. Click any finding to jump directly to its line in the editor. |
| **Security Scanner** | Browser-based static risk analysis scanning for possible exposed API keys (masked in previews), hardcoded credentials, `curl \| sh` pipes, destructive deletion instructions, outbound upload hints, prompt-injection patterns, and risky dynamic script calls. Clearly reports findings as potential risks—never certification. |
| **Token Analyzer** | Estimates tokens, characters, words, file sizes, section distribution chart, context window usage (`32K` / `128K` / `200K`), and progressive-disclosure budgets (~100 discovery / &lt;5,000 activation). Transparent estimation methodology included. |
| **Test Scenario Builder** | Create, edit, duplicate, and delete structured evaluation scenarios (`user input`, `expected behavior`, `expected output`, `notes`). Export JSON or readable Markdown test plans—explicitly distinguished from live execution results. |
| **Quality Score** | Rule-based rubric across metadata, clarity, structure, examples, reference integrity, documentation/test plans, and security findings. Transparent calculation; not official certification. |
| **8 Starter Templates** | Ready-to-customize, spec-valid templates: *Code Review*, *React Development*, *SEO Research*, *Documentation Writer*, *Bug Detection*, *Marketing Research*, *GitHub Repository Analyzer*, and *Data Analysis*. |
| **Export System** | Download `SKILL.md`, full folder-preserving `.zip` packages, validation reports (`.md`/`.json`), test scenarios (`.json`), test plans (`.md`), and package metadata (`.json`). |
| **Dark & Light Themes** | Obsidian dark mode by default plus crisp light mode, keyboard command search (`Cmd/Ctrl+K`), accessible dialogs, and responsive mobile, tablet, and desktop layouts. |

---

## Screenshots

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/overview.png" alt="Overview Dashboard (Dark Mode)" />
      <p align="center"><em>Overview Dashboard (Dark Mode)</em></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/builder.png" alt="Split-Screen Skill Builder" />
      <p align="center"><em>Split-Screen SKILL.md Editor & Sanitized Preview</em></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/validator.png" alt="Agent Skills Validator" />
      <p align="center"><em>Spec Validator with Jump-to-Line Diagnostics</em></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/tokens.png" alt="Token Analyzer" />
      <p align="center"><em>Token Distribution & Progressive Disclosure</em></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/templates.png" alt="Skill Templates" />
      <p align="center"><em>8 Spec-Valid Starter Templates</em></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/overview-light.png" alt="Overview Dashboard (Light Mode)" />
      <p align="center"><em>Crisp Light Theme</em></p>
    </td>
  </tr>
</table>

---

## Installation & Local Development

Prerequisites: **Node.js 20+** (Node 22 recommended) and **npm 10+**.

```bash
# 1. Clone the repository
git clone https://github.com/justalto/agent-skill-studio.git
cd agent-skill-studio

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Verify types, unit tests, lint, and production build:

```bash
npm run typecheck
npm test
npm run lint
npm run build
```

---

## Getting Started

1. Open [AgentSkill Studio](https://justalto.github.io/agent-skill-studio/) (or your local dev URL).
2. Click **New Skill**, **Import**, or pick a template under **Templates**.
3. Edit YAML frontmatter (`name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools`) and Markdown instructions side-by-side in **Skill Builder**.
4. Open **Validator** to resolve any spec errors or broken local references (click any finding to jump to its line).
5. Review **Security Scanner** for potential risks and **Token Analyzer** for progressive-disclosure budgets.
6. Author repeatable evaluation checklists in **Test Scenarios**, then click **Export ZIP** to download a ready-to-use skill folder.

See [`docs/GETTING_STARTED.md`](docs/GETTING_STARTED.md) for a step-by-step walkthrough.

---

## Example Use Cases

- **Standardizing team code review workflows** across developers using different AI coding agents (Claude Code, Cursor, Copilot, Codex).
- **Auditing third-party skills safely** by importing a downloaded ZIP into a local browser session and checking broken links and static security flags before installing.
- **Right-sizing oversized prompts** by visualizing which Markdown sections consume the most estimated context tokens and moving deep docs into `references/`.
- **Planning consistent agent evaluations** with structured JSON and Markdown test plans attached to pull requests.

---

## Architecture

AgentSkill Studio runs strictly inside the browser with modular TypeScript engines, zero mandatory backend, and `IndexedDB` persistence.

```mermaid
flowchart TB
  subgraph Browser["Browser (Local-First Runtime)"]
    UI["React 19 + Tailwind CSS v4 (10 Views)"]
    IDB[("IndexedDB Storage")]
    subgraph Core["Core Engines (src/core/)"]
      Parser["skillParser.ts"]
      Validator["validator.ts"]
      Scanner["securityScanner.ts"]
      Tokens["tokenAnalyzer.ts"]
      Quality["qualityScore.ts"]
      IO["importer.ts / exporter.ts"]
    end
    Preview["MarkdownPreview (marked + DOMPurify)"]
  end

  UI <--> IDB
  UI --> Core
  UI --> Preview
```

Read the full architecture and security boundary notes in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## Technology Stack

- **UI & Build:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons
- **Parsing & Safety:** `js-yaml` (`JSON_SCHEMA`), `JSZip`, `marked`, `DOMPurify`
- **Visualization:** Recharts
- **Local Persistence:** `IndexedDB` via `idb`
- **Testing & Quality:** Vitest, Testing Library, Oxlint, GitHub Actions CI

---

## Verified Compatibility Profiles

The following AI coding agent tools are listed on the official [Agent Skills Client Showcase](https://agentskills.io/home) (verified December 2026). Always confirm the exact discovery directory for your installed client version:

| Client | Vendor | Common Skill Directory | `allowed-tools` |
| --- | --- | --- | --- |
| Claude Code | Anthropic | `.claude/skills/<skill-name>/` | Experimental |
| Cursor | Anysphere | `.cursor/skills/<skill-name>/` | Partial |
| ChatGPT & Codex | OpenAI | `.agents/skills/<skill-name>/` | Partial |
| Gemini CLI | Google | `.gemini/skills/<skill-name>/` | Partial |
| GitHub Copilot & VS Code | GitHub / Microsoft | `.github/skills/<skill-name>/` | Partial |
| OpenCode | OpenCode | `.opencode/skills/<skill-name>/` | Experimental |
| Roo Code | Roo Code | `.roo/skills/<skill-name>/` | Partial |
| Goose | Block | `.agents/skills/<skill-name>/` | Partial |
| Kiro | Amazon | `.kiro/skills/<skill-name>/` | Partial |
| OpenHands | OpenHands | `.openhands/skills/<skill-name>/` | Partial |

---

## Roadmap

See [`docs/ROADMAP.md`](docs/ROADMAP.md) for upcoming milestones, including CLI/GitHub Action validator parity, opt-in exact tokenization, local diff snapshots, and community templates.

## Contributing

Contributions of all sizes are welcome—bug fixes, validation rules, security patterns with tests, templates, and documentation improvements!

- Read [`CONTRIBUTING.md`](CONTRIBUTING.md) for local setup and PR guidelines.
- Look for [`good first issue`](https://github.com/justalto/agent-skill-studio/labels/good%20first%20issue) or [`help wanted`](https://github.com/justalto/agent-skill-studio/labels/help%20wanted) labels.
- Share ideas and custom templates in [GitHub Discussions](https://github.com/justalto/agent-skill-studio/discussions).
- Report security issues privately via [`SECURITY.md`](SECURITY.md).

## Support the Project

If AgentSkill Studio helps your workflow, consider giving the project a star on GitHub—it helps other developers discover this open-source tool.

## License

Released under the [MIT License](LICENSE).
