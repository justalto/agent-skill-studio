# Contributing to AgentSkill Studio

Thank you for your interest in contributing to **AgentSkill Studio**! Whether you're fixing a typo, adding a new skill template, improving a validation rule, or designing a new feature, your contributions are welcome.

## Ways to Contribute

- **Add a Skill Template:** Starter templates live in `src/data/templates.ts` and must pass the built-in validator against the [Agent Skills specification](https://agentskills.io/specification).
- **Improve Validation Rules:** Rules live in `src/core/validator.ts` with corresponding tests in `src/core/__tests__/`.
- **Enhance Security Scanner Rules:** Heuristic patterns live in `src/core/securityScanner.ts`. Please include both positive and negative test cases to minimize false positives.
- **Report Bugs or Suggest Features:** Open an issue using our structured templates.
- **Improve Documentation:** Help clarify guides in `docs/` or `README.md`.

## Local Development Setup

Prerequisites:
- Node.js 20+ (Node 22 recommended)
- npm 10+

```bash
# 1. Fork and clone the repository
git clone https://github.com/justalto/agent-skill-studio.git
cd agent-skill-studio

# 2. Install dependencies
npm install

# 3. Start the dev server
npm run dev
```

## Verification Before Submitting a PR

Please run all checks locally before opening a pull request:

```bash
npm run typecheck
npm test
npm run build
```

## Pull Request Guidelines

1. Keep pull requests focused on a single feature or fix.
2. Add or update unit tests for any changes to `src/core/`.
3. Preserve local-first privacy: never send user-imported files over the network and never execute imported scripts.
4. Keep UI changes consistent with our dark/light theme tokens in `src/index.css` and verify responsiveness across mobile, tablet, and desktop.
5. Follow conventional commit style (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).

## First-Time Contributors

Look for issues labeled `good first issue` or `help wanted`. If you have questions before starting, feel free to open a GitHub Discussion!
