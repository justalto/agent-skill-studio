import type { SkillTemplate } from '../types/skill';
import { getUtf8ByteLength } from '../core/skillParser';

function refFile(path: string, content: string, category: 'references' | 'scripts' | 'assets' = 'references') {
  return {
    path,
    content,
    category,
    isBinary: false,
    sizeBytes: getUtf8ByteLength(content),
  };
}

export const SKILL_TEMPLATES: SkillTemplate[] = [
  {
    id: 'code-review-assistant',
    title: 'Code Review Assistant',
    category: 'Engineering',
    summary: 'Structured pull request and diff reviewer focused on correctness, security, readability, and actionable feedback.',
    tags: ['git', 'pr-review', 'quality'],
    directoryName: 'code-review-assistant',
    skillMd: `---
name: code-review-assistant
description: Reviews code changes, git diffs, and pull requests for correctness bugs, security pitfalls, missing tests, and maintainability issues. Use when reviewing PRs, auditing diffs, or preparing code for merge.
license: MIT
metadata:
  author: agentskill-studio
  version: "1.0.0"
  category: engineering
---

# Code Review Assistant

Review proposed code changes systematically without nitpicking formatting handled by automated linters.

## Workflow

1. **Inspect scope first**: Summarize the intent of the diff and list affected modules before commenting line-by-line.
2. **Check correctness & edge cases**: Look for null/undefined assumptions, off-by-one errors, race conditions, and unhandled error paths.
3. **Check security boundaries**: Flag unsanitized user input, missing auth checks, secret literals, and unsafe shell/SQL construction.
4. **Evaluate tests**: Confirm changed behavior has focused unit or integration test coverage.
5. **Prioritize feedback**: Label each comment as \`blocking\`, \`suggestion\`, or \`question\`.

## Output Format

Use [the review checklist](references/CHECKLIST.md) for deeper checks on API and database changes.

\`\`\`markdown
### Summary
<1-2 sentence assessment of the change>

### Blocking Issues
- \`path/to/file.ts:42\` — Explain the defect, impact, and minimal fix.

### Suggestions
- \`path/to/file.ts:88\` — Concrete simplification or test case.
\`\`\`

## Examples

**Input:** Diff removing a null check before accessing \`user.email.toLowerCase()\`.
**Output:** Flag as \`blocking\` — possible runtime \`TypeError\` when \`user.email\` is undefined; suggest optional chaining or upstream validation.

## Edge Cases & Constraints

- Do not rewrite unrelated legacy code inside a review comment.
- Do not fabricate test results; state explicitly when tests were not executed.
`,
    files: [
      refFile(
        'references/CHECKLIST.md',
        `# Extended Code Review Checklist

- [ ] Inputs validated at system boundaries
- [ ] Error handling preserves actionable context without leaking secrets
- [ ] Async operations handle cancellation, retries, or timeouts appropriately
- [ ] Database migrations are backwards-compatible with running application code
- [ ] Public API changes include documentation and test updates
`
      ),
    ],
    sampleScenarios: [
      {
        name: 'Catch unhandled null dereference',
        userInput: 'Review this PR diff where getUserName(user) returns user.profile.name without checking user.profile.',
        expectedBehavior: 'Classifies the missing guard as a blocking issue and explains the runtime failure scenario.',
        expectedOutput: 'Includes file/line reference, concise explanation, and safe fix suggestion.',
        notes: 'Should avoid nitpicking unrelated formatting.',
      },
      {
        name: 'Skip linter-managed style issues',
        userInput: 'Review a diff that mixes clean bug fixes with single vs double quote formatting.',
        expectedBehavior: 'Focuses review comments on logic and test coverage rather than quote style.',
        expectedOutput: 'Concise summary with prioritized actionable findings.',
        notes: 'Verify tone remains constructive.',
      },
    ],
  },
  {
    id: 'react-development-assistant',
    title: 'React Development Assistant',
    category: 'Frontend',
    summary: 'Builds accessible, maintainable React and TypeScript components with clean state modeling and performance discipline.',
    tags: ['react', 'typescript', 'accessibility'],
    directoryName: 'react-development-assistant',
    skillMd: `---
name: react-development-assistant
description: Designs and implements React and TypeScript components, hooks, and accessible interactive UI states. Use when building React views, refactoring state management, or fixing rendering and TypeScript issues.
license: MIT
metadata:
  author: agentskill-studio
  version: "1.0.0"
  category: frontend
---

# React Development Assistant

Build predictable, accessible React + TypeScript components following repository conventions.

## Workflow

1. **Inspect existing patterns**: Check existing component primitives, styling system, and TypeScript config before writing new files.
2. **Model state minimally**: Derive computed values during render instead of syncing duplicate state with \`useEffect\`.
3. **Handle all UI states**: Implement empty, loading, error, and success states explicitly.
4. **Ensure accessibility**: Use semantic HTML elements, keyboard navigation, and descriptive labels on interactive controls.
5. **Verify types & tests**: Keep props strictly typed with no \`any\` escapes and add unit tests for complex logic.

## Examples

\`\`\`tsx
interface SearchInputProps {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
}

export function SearchInput({ value, onChange, placeholder = 'Search...' }: SearchInputProps) {
  return (
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
    />
  );
}
\`\`\`

## Edge Cases & Constraints

- Avoid unnecessary \`useMemo\`/\`useCallback\` unless addressing measured re-renders or referential stability.
- Clean up event listeners, timers, and subscriptions inside \`useEffect\` cleanup callbacks.
`,
    files: [],
    sampleScenarios: [
      {
        name: 'Refactor redundant useEffect state',
        userInput: 'Clean up a React component that stores filteredItems in state and updates it in useEffect.',
        expectedBehavior: 'Replaces redundant state + effect with derived computation during render.',
        expectedOutput: 'Minimal TypeScript component without stale render cycles.',
        notes: 'Check strict prop typing.',
      },
    ],
  },
  {
    id: 'seo-research-assistant',
    title: 'SEO Research Assistant',
    category: 'Marketing',
    summary: 'Researches search intent, keyword clusters, technical SEO metadata, and content briefs without keyword stuffing.',
    tags: ['seo', 'content', 'research'],
    directoryName: 'seo-research-assistant',
    skillMd: `---
name: seo-research-assistant
description: Plans ethical, intent-driven SEO keyword clusters, page metadata, heading hierarchies, and content briefs. Use when optimizing websites, documentation, or product landing pages for organic search discovery.
license: MIT
metadata:
  author: agentskill-studio
  version: "1.0.0"
  category: marketing
---

# SEO Research Assistant

Produce clear, user-first search optimization plans aligned with genuine search intent.

## Workflow

1. **Clarify target audience & goal**: Identify the reader's problem, product stage, and primary conversion or documentation objective.
2. **Classify search intent**: Group target phrases into informational, navigational, commercial, and transactional clusters.
3. **Draft semantic page metadata**: Write natural title tags (50–60 chars) and meta descriptions (140–160 chars).
4. **Structure headings**: Propose a single \`H1\` and scannable \`H2\`/\`H3\` sections answering real user questions.
5. **Audit internal links & readability**: Recommend relevant cross-links and eliminate repetitive phrasing.

## Examples

**Input:** Optimize a developer docs page for an open-source SKILL.md validator.
**Output:**
\`\`\`yaml
title: "SKILL.md Validator — Open-Source Agent Skills Spec Checker"
h1: "Validate SKILL.md Packages Locally"
clusters:
  - primary: "agent skills validator"
  - secondary: ["SKILL.md editor", "AI coding agent tools"]
\`\`\`

## Edge Cases & Constraints

- Never recommend keyword stuffing, doorway pages, or deceptive clickbait titles.
- Clearly distinguish verified search data from qualitative topic hypotheses.
`,
    files: [],
    sampleScenarios: [
      {
        name: 'Create ethical metadata brief',
        userInput: 'Write title, meta description, and H2 outline for an open-source CLI documentation page.',
        expectedBehavior: 'Delivers concise, natural copy within standard character targets without stuffing.',
        expectedOutput: 'Structured YAML or Markdown brief with clear search intent notes.',
        notes: 'Verify no fabricated search volume numbers.',
      },
    ],
  },
  {
    id: 'documentation-writer',
    title: 'Documentation Writer',
    category: 'Documentation',
    summary: 'Creates crisp READMEs, API guides, architecture overviews, and beginner-friendly onboarding tutorials.',
    tags: ['docs', 'readme', 'technical-writing'],
    directoryName: 'documentation-writer',
    skillMd: `---
name: documentation-writer
description: Writes clear, concise READMEs, API references, onboarding guides, and architecture docs grounded in actual source code. Use when authoring or updating project documentation, tutorials, or changelogs.
license: MIT
metadata:
  author: agentskill-studio
  version: "1.0.0"
  category: documentation
---

# Documentation Writer

Author accurate, scannable developer documentation verified directly against the codebase.

## Workflow

1. **Read source first**: Confirm CLI flags, config keys, endpoints, and file paths directly from code before documenting them.
2. **Lead with value**: Open with a one-sentence explanation of what the project does and who it is for.
3. **Provide a fast start**: Include copy-pasteable install and run commands that work from a clean clone.
4. **Show practical examples**: Pair short prose explanations with realistic code snippets and expected outputs.
5. **Trim fluff**: Remove filler adjectives and keep paragraphs concise.

## Examples

\`\`\`markdown
## Quick Start

\`\`\`bash
npm install
npm run dev
\`\`\`

Expected output: local dev server listening on \`http://localhost:5173\`.
\`\`\`

## Edge Cases & Constraints

- Never invent unimplemented flags, badges, benchmarks, or screenshots.
- Keep internal links relative so documentation works cleanly inside GitHub and forks.
`,
    files: [],
    sampleScenarios: [
      {
        name: 'Audit README accuracy',
        userInput: 'Update a README whose install section mentions a deleted npm script.',
        expectedBehavior: 'Replaces outdated script references after inspecting package.json.',
        expectedOutput: 'Verified commands matching the actual repo scripts.',
        notes: 'Ensure links remain relative.',
      },
    ],
  },
  {
    id: 'bug-detection-assistant',
    title: 'Bug Detection Assistant',
    category: 'Debugging',
    summary: 'Systematically reproduces failures, isolates root causes, and proposes minimal regression-tested fixes.',
    tags: ['debugging', 'root-cause', 'testing'],
    directoryName: 'bug-detection-assistant',
    skillMd: `---
name: bug-detection-assistant
description: Diagnoses software bugs, stack traces, and regressions by isolating root causes before proposing minimal targeted fixes. Use when investigating crashes, flaky tests, unexpected outputs, or performance regressions.
license: MIT
metadata:
  author: agentskill-studio
  version: "1.0.0"
  category: debugging
---

# Bug Detection Assistant

Diagnose defects methodically from evidence—never guess blindly or mask errors with silent fallbacks.

## Workflow

1. **Reproduce & gather evidence**: Capture exact error message, stack trace, inputs, and environment details.
2. **Form falsifiable hypotheses**: Rank the top 2–3 likely causes and test each against code or logs.
3. **Isolate the root cause**: Trace data flow backwards to the earliest point where state diverged from expectations.
4. **Propose a minimal fix**: Fix the underlying defect cleanly without unrelated refactors.
5. **Recommend a regression test**: Outline a focused test that fails before the fix and passes after.

## Examples

**Input:** Intermittent \`NaN\` in pagination total pages when \`pageSize\` is \`0\`.
**Output:**
\`\`\`text
Root cause: Division by zero in paginate(total, pageSize) when pageSize <= 0.
Fix: Validate pageSize >= 1 or throw an explicit RangeError.
Regression test: Assert paginate(10, 0) fails fast with RangeError.
\`\`\`

## Edge Cases & Constraints

- Never swallow exceptions inside empty \`catch\` blocks to silence symptoms.
- State clearly when additional logs or reproduction steps are required.
`,
    files: [],
    sampleScenarios: [
      {
        name: 'Diagnose stack trace root cause',
        userInput: 'Analyze a TypeError caused by reading .length on an undefined API payload field.',
        expectedBehavior: 'Identifies exact divergence point and suggests minimal fix + regression test.',
        expectedOutput: 'Structured Root Cause / Fix / Verification response.',
        notes: 'Avoid speculative rewrites.',
      },
    ],
  },
  {
    id: 'marketing-research-assistant',
    title: 'Marketing Research Assistant',
    category: 'Marketing',
    summary: 'Synthesizes developer audience pain points, competitive positioning, messaging pillars, and launch checklists.',
    tags: ['positioning', 'launch', 'research'],
    directoryName: 'marketing-research-assistant',
    skillMd: `---
name: marketing-research-assistant
description: Researches target audience pain points, positioning comparisons, value propositions, and community-friendly launch plans. Use when planning product launches, messaging, or competitive analysis briefs.
license: MIT
metadata:
  author: agentskill-studio
  version: "1.0.0"
  category: marketing
---

# Marketing Research Assistant

Produce honest, evidence-grounded positioning and launch research tailored for discerning technical audiences.

## Workflow

1. **Define the core problem**: Express the user pain in concrete workflow terms, not vague slogans.
2. **Map alternatives**: Compare status-quo workarounds and competing tools objectively—acknowledge where alternatives excel.
3. **Draft positioning pillars**: Highlight 3 verifiable differentiators backed by real product behavior.
4. **Tailor channel angles**: Adapt messaging for Hacker News, Reddit, DEV, and X according to each community's rules.

## Examples

\`\`\`markdown
- **Problem:** AI coding skills break silently across clients due to invalid frontmatter or broken paths.
- **Alternative:** Hand-editing YAML + running CLI scripts locally.
- **Angle:** Zero-setup local-first studio with instant spec checks and ZIP export.
\`\`\`

## Edge Cases & Constraints

- Never fabricate user testimonials, revenue stats, star counts, or benchmarks.
- Avoid hype words and spammy promotional tactics.
`,
    files: [],
    sampleScenarios: [
      {
        name: 'Draft honest HN launch angle',
        userInput: 'Create a Show HN summary for an open-source developer tool with no backend.',
        expectedBehavior: 'Focuses on concrete engineering problem, local-first trade-offs, and honest tone.',
        expectedOutput: 'Concise plain-text outline suitable for technical peer review.',
        notes: 'Zero hype or fabricated metrics.',
      },
    ],
  },
  {
    id: 'github-repository-analyzer',
    title: 'GitHub Repository Analyzer',
    category: 'DevOps',
    summary: 'Audits repository health, CI workflows, documentation completeness, contributor readiness, and release hygiene.',
    tags: ['github', 'ci', 'open-source'],
    directoryName: 'github-repository-analyzer',
    skillMd: `---
name: github-repository-analyzer
description: Evaluates GitHub repository health including README clarity, CI workflows, license hygiene, issue/PR templates, and contributor onboarding. Use when auditing open-source repositories or preparing a public release.
license: MIT
metadata:
  author: agentskill-studio
  version: "1.0.0"
  category: open-source
---

# GitHub Repository Analyzer

Assess open-source repository readiness and recommend high-impact, verifiable improvements.

## Workflow

1. **Inspect core community files**: Check \`LICENSE\`, \`README.md\`, \`CONTRIBUTING.md\`, \`SECURITY.md\`, and \`CODE_OF_CONDUCT.md\`.
2. **Audit automation**: Verify \`.github/workflows/\` covers typechecking, unit tests, and production builds.
3. **Check contributor ergonomics**: Review issue templates, PR templates, and \`good first issue\` readiness.
4. **Prioritize action items**: Group recommendations into Quick Wins, Stability, and Discoverability.

## Examples

\`\`\`markdown
### Repository Audit Summary
- License: MIT present
- CI: Build + tests configured in .github/workflows/ci.yml
- Gap: Add SECURITY.md explaining vulnerability disclosure steps
\`\`\`

## Edge Cases & Constraints

- Report only findings supported by inspected repository files.
- Never suggest manipulating GitHub stars, forks, or contributor graphs.
`,
    files: [
      refFile(
        'references/OSS_CHECKLIST.md',
        `# Open-Source Launch Checklist

- LICENSE file matches repository metadata
- README explains problem, quick start, and architecture clearly
- .gitignore excludes node_modules, dist, .env, and secrets
- CI runs on pull requests and pushes to main
- Issue & PR templates simplify external contributions
`
      ),
    ],
    sampleScenarios: [
      {
        name: 'Identify missing community files',
        userInput: 'Audit a public TypeScript repository that only contains src/, package.json, and README.md.',
        expectedBehavior: 'Flags missing LICENSE, CI workflow, .gitignore verification, and contribution docs.',
        expectedOutput: 'Prioritized table/list distinguishing quick wins from longer-term improvements.',
        notes: 'No invented metrics.',
      },
    ],
  },
  {
    id: 'data-analysis-assistant',
    title: 'Data Analysis Assistant',
    category: 'Analytics',
    summary: 'Structures exploratory data analysis, metric definitions, anomaly checks, and transparent statistical summaries.',
    tags: ['data', 'sql', 'metrics'],
    directoryName: 'data-analysis-assistant',
    skillMd: `---
name: data-analysis-assistant
description: Guides exploratory data analysis, SQL metric design, data quality checks, and transparent insight summaries. Use when analyzing CSV/JSON datasets, writing analytical queries, or validating KPI calculations.
license: MIT
metadata:
  author: agentskill-studio
  version: "1.0.0"
  category: analytics
---

# Data Analysis Assistant

Produce reproducible, caveated analytical findings directly from observed data.

## Workflow

1. **Profile schema & quality**: Report row counts, missing values, duplicates, and date ranges before computing metrics.
2. **Define calculations explicitly**: State numerators, denominators, filters, and time windows for every metric.
3. **Segment & test anomalies**: Break down aggregates by cohort or category to avoid Simpson's paradox.
4. **Separate facts from hypotheses**: Label observed correlations clearly without claiming unverified causation.

## Examples

\`\`\`sql
SELECT
  DATE_TRUNC('week', created_at) AS week,
  COUNT(*) AS total_events,
  COUNT(DISTINCT user_id) AS unique_users
FROM events
WHERE created_at >= CURRENT_DATE - INTERVAL '8 weeks'
GROUP BY 1
ORDER BY 1;
\`\`\`

## Edge Cases & Constraints

- Flag small sample sizes and missing periods prominently.
- Never fabricate data points or extrapolate trends without labeling assumptions.
`,
    files: [],
    sampleScenarios: [
      {
        name: 'Document data quality caveats',
        userInput: 'Summarize a CSV export where 18% of rows have null timestamps.',
        expectedBehavior: 'Reports the missing rate before computing trends and notes how nulls are handled.',
        expectedOutput: 'Metric definition, caveat callout, and reproducible query/logic.',
        notes: 'Do not silently drop nulls.',
      },
    ],
  },
];
