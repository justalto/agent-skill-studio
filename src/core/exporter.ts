import JSZip from 'jszip';
import type {
  SkillProject,
  TestScenario,
  ValidationResult,
} from '../types/skill';
import { normalizeRelativePath, parseSkillMd } from './skillParser';
import { validateSkill } from './validator';
import { scanSkillSecurity } from './securityScanner';
import { calculateQualityScore } from './qualityScore';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeSlug(name: string): string {
  return (name || 'agent-skill').replace(/[^a-zA-Z0-9._-]+/g, '-').toLowerCase();
}

export function downloadSkillMarkdown(project: SkillProject): void {
  const blob = new Blob([project.skillMd], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, `${safeSlug(project.directoryName)}-SKILL.md`);
}

export async function buildSkillZipBlob(project: SkillProject): Promise<Blob> {
  const zip = new JSZip();
  const rootName = safeSlug(project.directoryName);
  const folder = zip.folder(rootName)!;

  folder.file('SKILL.md', project.skillMd);

  for (const file of project.files) {
    const clean = normalizeRelativePath(file.path);
    if (!clean || clean === 'SKILL.md' || clean.includes('..')) continue;
    folder.file(clean, file.content);
  }

  return zip.generateAsync({ type: 'blob' });
}

export async function downloadSkillZip(project: SkillProject): Promise<void> {
  const blob = await buildSkillZipBlob(project);
  triggerDownload(blob, `${safeSlug(project.directoryName)}.zip`);
}

export function downloadMetadataJson(project: SkillProject): void {
  const parsed = parseSkillMd(project.skillMd);
  const validation = validateSkill(project);
  const security = scanSkillSecurity(project);
  const quality = calculateQualityScore(project, validation, security);

  const payload = {
    schema: 'agentskills.io/v1',
    directoryName: project.directoryName,
    frontmatter: parsed.frontmatter,
    files: ['SKILL.md', ...project.files.map((f) => f.path)],
    testScenarioCount: project.testScenarios.length,
    validation: {
      isValid: validation.isValid,
      errors: validation.errorCount,
      warnings: validation.warningCount,
      passed: validation.passedCount,
    },
    securitySummary: security.summary,
    qualityScore: {
      total: quality.totalScore,
      max: quality.maxScore,
      grade: quality.grade,
      disclaimer: quality.disclaimer,
    },
    exportedAt: new Date().toISOString(),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `${safeSlug(project.directoryName)}-metadata.json`);
}

export function downloadTestScenariosJson(project: SkillProject): void {
  const payload = {
    skillName: project.directoryName,
    note: 'These are authored test plans. Exporting does not imply an AI agent has executed or passed them.',
    exportedAt: new Date().toISOString(),
    scenarios: project.testScenarios,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `${safeSlug(project.directoryName)}-test-scenarios.json`);
}

export function generateTestPlanMarkdown(project: SkillProject, scenarios?: TestScenario[]): string {
  const list = scenarios ?? project.testScenarios;
  const lines: string[] = [
    `# Test Plan: ${project.directoryName}`,
    '',
    '> **Note:** This document is a structured test plan for manual or automated evaluation. It does **not** certify that any AI agent has executed or passed these scenarios.',
    '',
    `- **Generated:** ${new Date().toISOString().split('T')[0]}`,
    `- **Scenarios:** ${list.length}`,
    '',
  ];

  if (list.length === 0) {
    lines.push('_No test scenarios defined yet._');
    return lines.join('\n');
  }

  list.forEach((s, idx) => {
    lines.push(`## ${idx + 1}. ${s.name}`);
    lines.push('');
    lines.push(`**User Input**`);
    lines.push('```text');
    lines.push(s.userInput || '(empty)');
    lines.push('```');
    lines.push('');
    lines.push(`**Expected Behavior**`);
    lines.push(s.expectedBehavior || '_Not specified._');
    lines.push('');
    lines.push(`**Expected Output Characteristics**`);
    lines.push(s.expectedOutput || '_Not specified._');
    lines.push('');
    if (s.notes) {
      lines.push(`**Notes**`);
      lines.push(s.notes);
      lines.push('');
    }
    lines.push('- [ ] Evaluated manually or via automated harness');
    lines.push('');
  });

  return lines.join('\n');
}

export function downloadTestPlanMarkdown(project: SkillProject): void {
  const md = generateTestPlanMarkdown(project);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, `${safeSlug(project.directoryName)}-test-plan.md`);
}

export function generateValidationReportMarkdown(
  project: SkillProject,
  result?: ValidationResult
): string {
  const res = result ?? validateSkill(project);
  const lines: string[] = [
    `# Validation Report: ${project.directoryName}`,
    '',
    `- **Specification:** https://agentskills.io/specification`,
    `- **Status:** ${res.isValid ? 'Valid (0 errors)' : `Invalid (${res.errorCount} error(s))`}`,
    `- **Summary:** ${res.passedCount} passed · ${res.warningCount} warning(s) · ${res.errorCount} error(s) · ${res.infoCount} info`,
    `- **Generated:** ${new Date().toISOString()}`,
    '',
    '## Findings',
    '',
  ];

  for (const issue of res.issues) {
    lines.push(`### [${issue.severity.toUpperCase()}] ${issue.title}`);
    lines.push(`- **Rule:** \`${issue.ruleId}\``);
    lines.push(`- **Location:** \`${issue.location}\``);
    lines.push(`- **Explanation:** ${issue.explanation}`);
    lines.push(`- **Suggestion:** ${issue.suggestion}`);
    lines.push('');
  }

  return lines.join('\n');
}

export function downloadValidationReportJson(project: SkillProject, result?: ValidationResult): void {
  const res = result ?? validateSkill(project);
  const blob = new Blob(
    [JSON.stringify({ skillName: project.directoryName, exportedAt: new Date().toISOString(), ...res }, null, 2)],
    { type: 'application/json' }
  );
  triggerDownload(blob, `${safeSlug(project.directoryName)}-validation-report.json`);
}

export function downloadValidationReportMarkdown(project: SkillProject, result?: ValidationResult): void {
  const md = generateValidationReportMarkdown(project, result);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, `${safeSlug(project.directoryName)}-validation-report.md`);
}
