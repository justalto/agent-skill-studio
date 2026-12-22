import type {
  SkillProject,
  ValidationIssue,
  ValidationResult,
} from '../types/skill';
import {
  extractLocalReferences,
  findFrontmatterKeyLine,
  getUtf8ByteLength,
  normalizeRelativePath,
  parseSkillMd,
} from './skillParser';

const VALID_SPEC_KEYS = new Set([
  'name',
  'description',
  'license',
  'compatibility',
  'metadata',
  'allowed-tools',
]);

// Unicode lowercase letters, ASCII digits, and hyphens only
const NAME_CHAR_RE = /^[\p{Ll}0-9-]+$/u;

export function validateSkill(project: Pick<SkillProject, 'directoryName' | 'skillMd' | 'files'>): ValidationResult {
  const issues: ValidationIssue[] = [];
  let seq = 0;
  const push = (issue: Omit<ValidationIssue, 'id'>) => {
    seq += 1;
    issues.push({ id: `val-${seq}`, ...issue });
  };

  // 1. SKILL.md existence & non-empty check
  const hasSkillMd = typeof project.skillMd === 'string' && project.skillMd.trim().length > 0;
  if (!hasSkillMd) {
    push({
      ruleId: 'skill-md-required',
      severity: 'error',
      title: 'Missing or empty SKILL.md',
      location: 'SKILL.md',
      line: 1,
      explanation: 'Every Agent Skill package must contain a non-empty SKILL.md file at the skill root.',
      suggestion: 'Add YAML frontmatter with "name" and "description", followed by Markdown instructions.',
      target: 'frontmatter',
      filePath: 'SKILL.md',
    });
    return finalize(issues, null, '', 0);
  }

  push({
    ruleId: 'skill-md-exists',
    severity: 'passed',
    title: 'SKILL.md present at package root',
    location: 'SKILL.md',
    line: 1,
    explanation: 'The required SKILL.md entry file exists and contains content.',
    suggestion: 'No action needed.',
    target: 'frontmatter',
    filePath: 'SKILL.md',
  });

  // 2. Frontmatter parsing
  const parsed = parseSkillMd(project.skillMd);
  if (!parsed.hasFrontmatter) {
    push({
      ruleId: 'frontmatter-required',
      severity: 'error',
      title: 'Missing YAML frontmatter',
      location: 'SKILL.md:1',
      line: 1,
      explanation: 'SKILL.md must begin with YAML frontmatter delimited by "---" lines.',
      suggestion: 'Wrap your metadata keys ("name" and "description") between "---" delimiters at line 1.',
      target: 'frontmatter',
      filePath: 'SKILL.md',
    });
    return finalize(issues, null, parsed.body, 0);
  }

  if (parsed.yamlError) {
    push({
      ruleId: 'frontmatter-yaml-syntax',
      severity: 'error',
      title: 'Invalid YAML frontmatter',
      location: `SKILL.md:${parsed.yamlError.line ?? 1}`,
      line: parsed.yamlError.line ?? 1,
      explanation: parsed.yamlError.message,
      suggestion: 'Fix indentation, quotes, and ensure frontmatter is a valid YAML mapping closed with "---".',
      target: 'frontmatter',
      filePath: 'SKILL.md',
    });
    return finalize(issues, null, parsed.body, parsed.frontmatterEndLine);
  }

  const fm = parsed.frontmatter!;
  push({
    ruleId: 'frontmatter-valid-yaml',
    severity: 'passed',
    title: 'Valid YAML frontmatter syntax',
    location: `SKILL.md:1-${parsed.frontmatterEndLine}`,
    line: 1,
    explanation: 'Frontmatter parsed cleanly as a YAML key-value mapping.',
    suggestion: 'No action needed.',
    target: 'frontmatter',
    filePath: 'SKILL.md',
  });

  // 3. Required `name` field checks
  const nameLine = findFrontmatterKeyLine(project.skillMd, 'name');
  if (typeof fm.name !== 'string' || fm.name.trim().length === 0) {
    push({
      ruleId: 'name-required',
      severity: 'error',
      title: 'Missing required "name" field',
      location: `SKILL.md:${nameLine}`,
      line: nameLine,
      explanation: 'The Agent Skills specification requires a non-empty string "name" field.',
      suggestion: 'Add `name: your-skill-name` using lowercase letters, numbers, and single hyphens.',
      target: 'name',
      filePath: 'SKILL.md',
    });
  } else {
    const name = fm.name;
    let nameValid = true;

    if (name.length > 64) {
      nameValid = false;
      push({
        ruleId: 'name-max-length',
        severity: 'error',
        title: `Skill name exceeds 64 characters (${name.length}/64)`,
        location: `SKILL.md:${nameLine}`,
        line: nameLine,
        explanation: 'The spec limits "name" to 1–64 characters.',
        suggestion: 'Shorten the skill name to 64 characters or fewer.',
        target: 'name',
        filePath: 'SKILL.md',
      });
    }

    if (name !== name.trim()) {
      nameValid = false;
      push({
        ruleId: 'name-whitespace',
        severity: 'error',
        title: 'Skill name contains leading or trailing whitespace',
        location: `SKILL.md:${nameLine}`,
        line: nameLine,
        explanation: 'Skill names cannot contain whitespace.',
        suggestion: `Trim whitespace so the name is "${name.trim()}".`,
        target: 'name',
        filePath: 'SKILL.md',
      });
    }

    if (!NAME_CHAR_RE.test(name)) {
      nameValid = false;
      push({
        ruleId: 'name-invalid-chars',
        severity: 'error',
        title: 'Skill name contains disallowed characters',
        location: `SKILL.md:${nameLine}`,
        line: nameLine,
        explanation: 'Names may only contain lowercase alphanumeric characters (a-z, 0-9) and hyphens (-).',
        suggestion: 'Remove uppercase letters, underscores, spaces, and punctuation.',
        target: 'name',
        filePath: 'SKILL.md',
      });
    }

    if (name.startsWith('-') || name.endsWith('-')) {
      nameValid = false;
      push({
        ruleId: 'name-edge-hyphen',
        severity: 'error',
        title: 'Skill name starts or ends with a hyphen',
        location: `SKILL.md:${nameLine}`,
        line: nameLine,
        explanation: 'The spec forbids leading or trailing hyphens in "name".',
        suggestion: `Change "${name}" to "${name.replace(/^-+|-+$/g, '')}".`,
        target: 'name',
        filePath: 'SKILL.md',
      });
    }

    if (name.includes('--')) {
      nameValid = false;
      push({
        ruleId: 'name-consecutive-hyphens',
        severity: 'error',
        title: 'Skill name contains consecutive hyphens ("--")',
        location: `SKILL.md:${nameLine}`,
        line: nameLine,
        explanation: 'The spec prohibits consecutive hyphens in the skill name.',
        suggestion: `Collapse repeated hyphens to "${name.replace(/-+/g, '-')}".`,
        target: 'name',
        filePath: 'SKILL.md',
      });
    }

    if (nameValid) {
      push({
        ruleId: 'name-format-valid',
        severity: 'passed',
        title: `Valid skill name "${name}"`,
        location: `SKILL.md:${nameLine}`,
        line: nameLine,
        explanation: 'Meets length (1–64) and lowercase hyphenated naming rules.',
        suggestion: 'No action needed.',
        target: 'name',
        filePath: 'SKILL.md',
      });
    }

    // Directory name must match frontmatter name
    if (project.directoryName && project.directoryName !== name) {
      push({
        ruleId: 'directory-name-mismatch',
        severity: 'error',
        title: 'Directory name does not match frontmatter "name"',
        location: `${project.directoryName}/SKILL.md:${nameLine}`,
        line: nameLine,
        explanation: `Package folder "${project.directoryName}" must match frontmatter name "${name}".`,
        suggestion: `Rename either the directory or the frontmatter "name" field so both are "${name}".`,
        target: 'name',
        filePath: 'SKILL.md',
      });
    } else if (project.directoryName === name) {
      push({
        ruleId: 'directory-name-match',
        severity: 'passed',
        title: 'Directory name matches frontmatter "name"',
        location: `${project.directoryName}/`,
        explanation: `Folder "${project.directoryName}" aligns with frontmatter name.`,
        suggestion: 'No action needed.',
        target: 'name',
        filePath: 'SKILL.md',
      });
    }
  }

  // 4. Required `description` field checks
  const descLine = findFrontmatterKeyLine(project.skillMd, 'description');
  if (typeof fm.description !== 'string' || fm.description.trim().length === 0) {
    push({
      ruleId: 'description-required',
      severity: 'error',
      title: 'Missing required "description" field',
      location: `SKILL.md:${descLine}`,
      line: descLine,
      explanation: 'Agents rely on "description" during discovery to decide when to activate this skill.',
      suggestion: 'Add a concise description explaining both what the skill does and when to use it.',
      target: 'description',
      filePath: 'SKILL.md',
    });
  } else {
    const desc = fm.description.trim();
    if (desc.length > 1024) {
      push({
        ruleId: 'description-max-length',
        severity: 'error',
        title: `Description exceeds 1024 characters (${desc.length}/1024)`,
        location: `SKILL.md:${descLine}`,
        line: descLine,
        explanation: 'The spec limits "description" to 1–1024 characters.',
        suggestion: 'Condense the description to focus on primary capabilities and trigger keywords.',
        target: 'description',
        filePath: 'SKILL.md',
      });
    } else {
      push({
        ruleId: 'description-valid',
        severity: 'passed',
        title: `Description length valid (${desc.length}/1024 chars)`,
        location: `SKILL.md:${descLine}`,
        line: descLine,
        explanation: 'Description is non-empty and within the specification character limit.',
        suggestion: 'No action needed.',
        target: 'description',
        filePath: 'SKILL.md',
      });

      if (desc.length < 30) {
        push({
          ruleId: 'description-too-brief',
          severity: 'warning',
          title: 'Description may be too brief for reliable discovery',
          location: `SKILL.md:${descLine}`,
          line: descLine,
          explanation: `At ${desc.length} characters, agents may miss relevant triggers.`,
          suggestion: 'Include both what the skill does and "Use when..." trigger phrasing with keywords.',
          target: 'description',
          filePath: 'SKILL.md',
        });
      } else if (!/\b(use when|when working|when asked|use for|trigger|whenever)\b/i.test(desc)) {
        push({
          ruleId: 'description-trigger-hint',
          severity: 'info',
          title: 'Consider adding explicit activation triggers',
          location: `SKILL.md:${descLine}`,
          line: descLine,
          explanation: 'Descriptions that state when to activate improve discovery accuracy across agents.',
          suggestion: 'Append a sentence like "Use when reviewing pull requests or auditing diffs."',
          target: 'description',
          filePath: 'SKILL.md',
        });
      }
    }
  }

  // 5. Optional fields: license, compatibility, metadata, allowed-tools
  if (fm.license !== undefined && typeof fm.license !== 'string') {
    const line = findFrontmatterKeyLine(project.skillMd, 'license');
    push({
      ruleId: 'license-type',
      severity: 'error',
      title: '"license" must be a string',
      location: `SKILL.md:${line}`,
      line,
      explanation: 'License should be a short license identifier (e.g., MIT) or filename reference.',
      suggestion: 'Set `license: MIT` or `license: Apache-2.0`.',
      target: 'license',
      filePath: 'SKILL.md',
    });
  }

  if (fm.compatibility !== undefined) {
    const line = findFrontmatterKeyLine(project.skillMd, 'compatibility');
    if (typeof fm.compatibility !== 'string') {
      push({
        ruleId: 'compatibility-type',
        severity: 'error',
        title: '"compatibility" must be a string',
        location: `SKILL.md:${line}`,
        line,
        explanation: 'The spec defines compatibility as a plain string up to 500 characters.',
        suggestion: 'Replace the value with a concise string describing required tools or runtime.',
        target: 'compatibility',
        filePath: 'SKILL.md',
      });
    } else if (fm.compatibility.length > 500) {
      push({
        ruleId: 'compatibility-max-length',
        severity: 'error',
        title: `Compatibility exceeds 500 characters (${fm.compatibility.length}/500)`,
        location: `SKILL.md:${line}`,
        line,
        explanation: 'The spec limits "compatibility" to 500 characters.',
        suggestion: 'Summarize environment requirements concisely and move detailed setup steps to references/.',
        target: 'compatibility',
        filePath: 'SKILL.md',
      });
    } else {
      push({
        ruleId: 'compatibility-valid',
        severity: 'passed',
        title: 'Compatibility field within limit',
        location: `SKILL.md:${line}`,
        line,
        explanation: `Uses ${fm.compatibility.length}/500 characters.`,
        suggestion: 'No action needed.',
        target: 'compatibility',
        filePath: 'SKILL.md',
      });
    }
  }

  if (fm.metadata !== undefined) {
    const line = findFrontmatterKeyLine(project.skillMd, 'metadata');
    if (typeof fm.metadata !== 'object' || fm.metadata === null || Array.isArray(fm.metadata)) {
      push({
        ruleId: 'metadata-type',
        severity: 'error',
        title: '"metadata" must be a key-value map',
        location: `SKILL.md:${line}`,
        line,
        explanation: 'The spec requires metadata to be a mapping of string keys to string values.',
        suggestion: 'Format metadata as indented key: "value" pairs (e.g., version: "1.0").',
        target: 'metadata',
        filePath: 'SKILL.md',
      });
    } else {
      const nonStringEntries = Object.entries(fm.metadata).filter(([, v]) => typeof v !== 'string');
      if (nonStringEntries.length > 0) {
        push({
          ruleId: 'metadata-string-values',
          severity: 'warning',
          title: 'Non-string values found in "metadata"',
          location: `SKILL.md:${line}`,
          line,
          explanation: `Keys with non-string values: ${nonStringEntries.map(([k]) => k).join(', ')}. The spec specifies string values.`,
          suggestion: 'Quote numeric or boolean values in YAML (e.g., version: "1.0").',
          target: 'metadata',
          filePath: 'SKILL.md',
        });
      } else {
        push({
          ruleId: 'metadata-valid',
          severity: 'passed',
          title: 'Metadata map contains string key-value pairs',
          location: `SKILL.md:${line}`,
          line,
          explanation: `Verified ${Object.keys(fm.metadata).length} metadata entr${Object.keys(fm.metadata).length === 1 ? 'y' : 'ies'}.`,
          suggestion: 'No action needed.',
          target: 'metadata',
          filePath: 'SKILL.md',
        });
      }
    }
  }

  if (fm['allowed-tools'] !== undefined) {
    const line = findFrontmatterKeyLine(project.skillMd, 'allowed-tools');
    if (typeof fm['allowed-tools'] !== 'string') {
      push({
        ruleId: 'allowed-tools-type',
        severity: 'error',
        title: '"allowed-tools" must be a space-separated string',
        location: `SKILL.md:${line}`,
        line,
        explanation: 'The experimental allowed-tools field expects a space-delimited string.',
        suggestion: 'Example: `allowed-tools: Bash(git:*) Read`',
        target: 'allowed-tools',
        filePath: 'SKILL.md',
      });
    } else {
      push({
        ruleId: 'allowed-tools-experimental',
        severity: 'info',
        title: '"allowed-tools" is experimental across clients',
        location: `SKILL.md:${line}`,
        line,
        explanation: 'Support for allowed-tools varies by AI coding agent implementation.',
        suggestion: 'Avoid assuming all clients will strictly enforce pre-approved tool lists.',
        target: 'allowed-tools',
        filePath: 'SKILL.md',
      });
    }
  }

  // Unknown top-level keys
  const unknownKeys = Object.keys(fm).filter((k) => !VALID_SPEC_KEYS.has(k));
  if (unknownKeys.length > 0) {
    push({
      ruleId: 'unknown-frontmatter-keys',
      severity: 'warning',
      title: `Non-standard frontmatter key(s): ${unknownKeys.join(', ')}`,
      location: `SKILL.md:1-${parsed.frontmatterEndLine}`,
      line: 2,
      explanation: 'Strict validators and some clients ignore or reject unknown top-level frontmatter keys.',
      suggestion: 'Move custom fields under the `metadata:` mapping for specification portability.',
      target: 'metadata',
      filePath: 'SKILL.md',
    });
  }

  // 6. Markdown body structure & progressive disclosure checks
  const bodyTrimmed = parsed.body.trim();
  if (bodyTrimmed.length === 0) {
    push({
      ruleId: 'empty-instructions',
      severity: 'error',
      title: 'Markdown instructions body is empty',
      location: `SKILL.md:${parsed.bodyStartLine}`,
      line: parsed.bodyStartLine,
      explanation: 'A skill without body instructions gives agents no procedural guidance once activated.',
      suggestion: 'Add step-by-step instructions, input/output examples, and edge-case notes.',
      target: 'body',
      filePath: 'SKILL.md',
    });
  } else {
    const bodyLines = parsed.body.replace(/\r\n/g, '\n').split('\n').length;
    if (bodyLines > 500) {
      push({
        ruleId: 'body-line-budget',
        severity: 'warning',
        title: `SKILL.md body exceeds recommended 500 lines (${bodyLines} lines)`,
        location: `SKILL.md:${parsed.bodyStartLine}`,
        line: parsed.bodyStartLine,
        explanation: 'Progressive disclosure recommends keeping SKILL.md under 500 lines to reduce context load.',
        suggestion: 'Move deep reference docs into `references/` and link to them from SKILL.md.',
        target: 'body',
        filePath: 'SKILL.md',
      });
    } else {
      push({
        ruleId: 'body-concise',
        severity: 'passed',
        title: `SKILL.md body within 500-line recommendation (${bodyLines} lines)`,
        location: `SKILL.md:${parsed.bodyStartLine}`,
        line: parsed.bodyStartLine,
        explanation: 'Helps agents conserve context window tokens on activation.',
        suggestion: 'No action needed.',
        target: 'body',
        filePath: 'SKILL.md',
      });
    }

    // Check headings structure
    const hasHeading = /^#{1,3}\s+.+/m.test(parsed.body);
    if (!hasHeading) {
      push({
        ruleId: 'missing-headings',
        severity: 'warning',
        title: 'No Markdown headings found in instructions',
        location: `SKILL.md:${parsed.bodyStartLine}`,
        line: parsed.bodyStartLine,
        explanation: 'Structured sections help agents navigate workflows reliably.',
        suggestion: 'Organize instructions with headings such as `## Workflow`, `## Examples`, and `## Edge Cases`.',
        target: 'body',
        filePath: 'SKILL.md',
      });
    }

    // Check examples presence
    const hasExamples = /\b(example|sample|input:|output:|```)/i.test(parsed.body);
    if (!hasExamples) {
      push({
        ruleId: 'missing-examples',
        severity: 'info',
        title: 'No concrete examples detected',
        location: `SKILL.md:${parsed.bodyStartLine}`,
        line: parsed.bodyStartLine,
        explanation: 'Examples of inputs and outputs significantly reduce ambiguity during execution.',
        suggestion: 'Add an `## Examples` section with fenced code blocks or realistic input/output pairs.',
        target: 'body',
        filePath: 'SKILL.md',
      });
    }

    // Check broken local references & nesting depth
    const availablePaths = new Set(
      project.files.map((f) => normalizeRelativePath(f.path))
    );
    availablePaths.add('SKILL.md');

    const refs = extractLocalReferences(parsed.body, parsed.bodyStartLine);
    let brokenCount = 0;
    for (const ref of refs) {
      if (ref.normalized.includes('..')) {
        brokenCount += 1;
        push({
          ruleId: 'invalid-parent-ref',
          severity: 'error',
          title: `Parent-directory traversal in reference "${ref.raw}"`,
          location: `SKILL.md:${ref.line}`,
          line: ref.line,
          explanation: 'References must remain inside the skill directory for portability and security.',
          suggestion: 'Move the referenced file inside `references/`, `scripts/`, or `assets/` and link relatively.',
          target: 'body',
          filePath: 'SKILL.md',
        });
        continue;
      }

      if (!availablePaths.has(ref.normalized)) {
        brokenCount += 1;
        push({
          ruleId: 'broken-local-reference',
          severity: 'error',
          title: `Missing referenced file "${ref.normalized}"`,
          location: `SKILL.md:${ref.line}`,
          line: ref.line,
          explanation: `SKILL.md references "${ref.raw}", but no matching file exists in the skill package.`,
          suggestion: `Create "${ref.normalized}" in the Files drawer or update the path in SKILL.md.`,
          target: 'files',
          filePath: 'SKILL.md',
        });
      } else {
        const depth = ref.normalized.split('/').length;
        if (depth > 2) {
          push({
            ruleId: 'deep-reference-nesting',
            severity: 'info',
            title: `Nested file reference "${ref.normalized}"`,
            location: `SKILL.md:${ref.line}`,
            line: ref.line,
            explanation: 'The spec recommends keeping file references one level deep from SKILL.md (e.g., references/FILE.md).',
            suggestion: 'Flatten deeply nested resource directories where practical.',
            target: 'files',
            filePath: 'SKILL.md',
          });
        }
      }
    }

    if (refs.length > 0 && brokenCount === 0) {
      push({
        ruleId: 'references-resolved',
        severity: 'passed',
        title: `All ${refs.length} local reference(s) resolved`,
        location: 'SKILL.md',
        line: parsed.bodyStartLine,
        explanation: 'Every local file link and resource path points to a file included in this package.',
        suggestion: 'No action needed.',
        target: 'files',
        filePath: 'SKILL.md',
      });
    }

    // Check file size of bundled references
    for (const file of project.files) {
      if (file.path === 'SKILL.md') continue;
      const bytes = file.sizeBytes || getUtf8ByteLength(file.content);
      if (bytes > 100 * 1024) {
        push({
          ruleId: 'large-bundled-file',
          severity: 'warning',
          title: `Large bundled file "${file.path}" (${Math.round(bytes / 1024)} KB)`,
          location: file.path,
          explanation: 'Very large resource files can strain agent context limits when opened.',
          suggestion: 'Split large documentation into smaller topic-focused reference files.',
          target: 'files',
          filePath: file.path,
        });
      }
    }
  }

  return finalize(issues, parsed.frontmatter, parsed.body, parsed.frontmatterEndLine);
}

function finalize(
  issues: ValidationIssue[],
  parsedFrontmatter: ValidationResult['parsedFrontmatter'],
  body: string,
  frontmatterLineCount: number
): ValidationResult {
  const passedCount = issues.filter((i) => i.severity === 'passed').length;
  const infoCount = issues.filter((i) => i.severity === 'info').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const errorCount = issues.filter((i) => i.severity === 'error').length;

  return {
    isValid: errorCount === 0,
    passedCount,
    infoCount,
    warningCount,
    errorCount,
    issues,
    parsedFrontmatter,
    body,
    frontmatterLineCount,
  };
}
