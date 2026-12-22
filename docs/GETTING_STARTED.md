# Getting Started with AgentSkill Studio

This guide walks you from a blank workspace to a validated, packaged `SKILL.md` archive in a few minutes.

## 1. Create or Import a Skill

- **From Scratch:** Click **New Skill** in the top navigation bar. AgentSkill Studio creates a spec-compliant folder slug and starter frontmatter.
- **From a Template:** Open **Templates**, preview any of the 8 built-in skills, and click **Use Template**.
- **From Existing Files:** Click **Import** on the Overview or My Skills view. You can:
  - Drop or select a single `SKILL.md` file
  - Drop or select a `.zip` package
  - Select a local folder containing `SKILL.md`
  - Paste raw Markdown directly

> All parsing happens locally inside your browser. Unsupported binary files are preserved with a warning rather than silently discarded.

## 2. Edit Metadata and Instructions

Open **Skill Builder**:
- Use the left **Metadata** drawer to edit `name`, `description`, `license`, `compatibility`, `allowed-tools`, and custom `metadata` key-value pairs.
- Switch to the **Files** tab in the drawer to add files under `references/`, `scripts/`, or `assets/`.
- Edit raw YAML + Markdown in the center syntax-highlighted pane and inspect the sanitized live preview on the right.
- Changes auto-save to `IndexedDB`. Use Undo/Redo buttons in the toolbar anytime.

## 3. Validate Against the Agent Skills Spec

Open **Validator** to run automated checks based on [agentskills.io/specification](https://agentskills.io/specification):
- Click any finding to jump directly to the corresponding file and line in **Skill Builder**.
- Export results as Markdown or JSON for PR reviews or team documentation.

## 4. Check Security Risks & Token Budgets

- **Security Scanner:** Reviews all text files statically for potential leaked keys (masked), risky shell commands, deletion instructions, network exfiltration patterns, and prompt-injection phrases. Remember that heuristic findings require human judgment—they do not certify safety or prove maliciousness.
- **Token Analyzer:** Breaks down estimated token usage by section and compares against the progressive-disclosure recommendation (`~100` tokens discovery, `<5,000` tokens activation).

## 5. Build a Test Plan & Export

- Open **Test Scenarios** to write repeatable evaluation prompts, expected behavior, and output criteria. Export as JSON or a readable Markdown checklist.
- Return to **Skill Builder** (or **My Skills**) and click **Export ZIP** to download `<skill-name>.zip` with preserved directory layout ready for your compatible AI coding agent.
