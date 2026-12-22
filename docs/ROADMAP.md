# Roadmap

This roadmap reflects practical, high-value milestones driven by developer feedback. Items are prioritized by real workflow usefulness rather than vanity metrics.

## v1.0 (Current)
- [x] Complete local-first workspace with IndexedDB persistence
- [x] Split-screen syntax-highlighted `SKILL.md` editor with sanitized live preview
- [x] Spec-compliant validator aligned with `agentskills.io/specification`
- [x] Browser-only static Security Scanner with masked secret previews
- [x] Token Analyzer with section chart and progressive-disclosure budget
- [x] Test Scenario Builder with JSON and Markdown test plan exports
- [x] 8 starter skill templates & transparent rule-based Quality Score
- [x] GitHub Actions CI & automated GitHub Pages deployment

## Next High-Impact Improvements (v1.1 – v1.3)
1. **CLI Parity & GitHub Action (`skills-check`)** — Run the exact same `src/core/validator.ts` and `securityScanner.ts` rules in CI pipelines on pull requests.
2. **Exact Tokenizer Plugin Option** — Optional WASM `tiktoken` download (opt-in) so users can toggle between fast zero-download estimates and exact OpenAI/model token counts.
3. **Skill Diff & Version Snapshots** — Save local version checkpoints in IndexedDB and compare `SKILL.md` revisions side-by-side before exporting.
4. **Community Template Registry** — Curated PR-reviewed templates contributed by the community across more domains (Rust, Go, SQL migrations, Playwright QA, security audits).
5. **Keyboard-First Editing & Multi-Tab Files** — Open `SKILL.md` and `references/*.md` side-by-side with `Ctrl/Cmd+S` snapshot shortcut and drag-and-drop file tree reordering.

Have an idea? Open a [Feature Request](https://github.com/justalto/agent-skill-studio/issues/new?template=feature_request.yml) or join [GitHub Discussions](https://github.com/justalto/agent-skill-studio/discussions).
