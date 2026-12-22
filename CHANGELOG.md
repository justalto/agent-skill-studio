# Changelog

All notable changes to AgentSkill Studio will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-22

### Added
- **Overview Dashboard** with live IndexedDB-backed metrics, quick actions, recent skills, and activity log.
- **Visual Skill Builder** with split-screen syntax-highlighted YAML/Markdown editor, sanitized live preview, undo/redo, auto-save, multi-file management (`scripts/`, `references/`, `assets/`), copy Markdown, and export.
- **Local Skill Importer** supporting `SKILL.md` files, `.zip` archives, folder selection, and raw Markdown paste—never discards unsupported files silently and reports structural issues.
- **Spec-Compliant Validator** aligned with the open [Agent Skills specification](https://agentskills.io/specification) (name regex, length, directory match, description constraints, compatibility limit, metadata map, allowed-tools, broken local references, progressive disclosure warnings, and clickable jump-to-editor navigation).
- **Browser-Based Security Scanner** detecting potential exposed API keys, credentials, dangerous shell commands, deletion instructions, unexpected network access, prompt injection patterns, and risky scripts (static analysis only—never executes code).
- **Token Analyzer** estimating tokens, words, characters, file sizes, section distribution chart, and progressive-disclosure context usage with transparent methodology notes.
- **Test Scenario Builder** to create, edit, duplicate, delete, and export structured test plans (JSON & Markdown).
- **Quality Score Engine** providing a transparent rule-based breakdown across metadata, clarity, structure, examples, references, documentation, and security findings.
- **8 Starter Templates** (SEO Research, Code Review, React Development, Documentation Writer, Bug Detection, Marketing Research, GitHub Repo Analyzer, Data Analysis).
- **Export System** for `SKILL.md`, complete ZIP packages, JSON metadata, test scenarios, and validation reports.
- **Verified Client Compatibility Profiles** sourced from `agentskills.io`.
- **Dark & Light Themes**, responsive mobile/tablet/desktop layout, keyboard command search (`Cmd/Ctrl+K`), accessible dialogs, and IndexedDB local-first persistence.
- **GitHub Actions CI & GitHub Pages Deployment** workflows, issue/PR templates, and full open-source community documentation.
