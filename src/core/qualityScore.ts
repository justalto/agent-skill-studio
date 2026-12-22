import type {
  QualityDimension,
  QualityScoreResult,
  SecurityScanResult,
  SkillProject,
  ValidationResult,
} from '../types/skill';
import { validateSkill } from './validator';
import { scanSkillSecurity } from './securityScanner';
import { extractLocalReferences, parseSkillMd } from './skillParser';

export const QUALITY_DISCLAIMER =
  'This rule-based quality score is a transparent heuristic to guide authoring. It is not an official certification or guarantee of agent performance.';

export function calculateQualityScore(
  project: Pick<SkillProject, 'directoryName' | 'skillMd' | 'files' | 'testScenarios'>,
  existingValidation?: ValidationResult,
  existingSecurity?: SecurityScanResult
): QualityScoreResult {
  const validation = existingValidation ?? validateSkill(project);
  const security = existingSecurity ?? scanSkillSecurity(project);
  const parsed = parseSkillMd(project.skillMd);
  const fm = parsed.frontmatter;
  const body = parsed.body.trim();

  const dimensions: QualityDimension[] = [];

  // 1. Metadata completeness (20 pts)
  let metaScore = 0;
  const metaNotes: string[] = [];
  if (fm?.name && !validation.issues.some((i) => i.ruleId.startsWith('name-') && i.severity === 'error')) {
    metaScore += 6;
  } else {
    metaNotes.push('fix name');
  }
  if (fm?.description && fm.description.trim().length >= 30 && fm.description.trim().length <= 1024) {
    metaScore += 8;
  } else if (fm?.description) {
    metaScore += 4;
    metaNotes.push('expand description');
  } else {
    metaNotes.push('add description');
  }
  if (fm?.license) metaScore += 3;
  else metaNotes.push('add license');
  if (fm?.metadata && Object.keys(fm.metadata).length > 0) metaScore += 3;
  else metaNotes.push('add metadata');
  dimensions.push({
    key: 'metadata',
    label: 'Metadata completeness',
    score: metaScore,
    maxScore: 20,
    reason: metaNotes.length === 0 ? 'Name, description, license, and metadata are complete.' : `Improve: ${metaNotes.join(', ')}.`,
  });

  // 2. Instruction clarity (20 pts)
  let clarityScore = 0;
  const words = body ? body.split(/\s+/).length : 0;
  if (words >= 80 && words <= 2500) clarityScore += 10;
  else if (words >= 30) clarityScore += 6;
  else if (words > 0) clarityScore += 3;

  const hasSteps = /(?:^|\n)\s*(?:\d+\.|- \[ \]|##\s*(?:workflow|steps|instructions|process))/i.test(body);
  if (hasSteps) clarityScore += 5;
  const hasTriggerLanguage = fm?.description && /\b(use when|when working|when asked|use for)\b/i.test(fm.description);
  if (hasTriggerLanguage) clarityScore += 5;

  dimensions.push({
    key: 'clarity',
    label: 'Instruction clarity',
    score: clarityScore,
    maxScore: 20,
    reason:
      clarityScore === 20
        ? 'Actionable length, explicit steps, and trigger phrasing present.'
        : 'Use numbered steps, clear activation triggers, and 80–2500 concise words.',
  });

  // 3. Structure & progressive disclosure (15 pts)
  let structScore = 0;
  const headings = (body.match(/^#{1,3}\s+.+/gm) || []).length;
  const bodyLines = body ? body.split('\n').length : 0;
  if (headings >= 3) structScore += 8;
  else if (headings >= 1) structScore += 4;
  if (bodyLines > 0 && bodyLines <= 500) structScore += 4;
  if (!validation.issues.some((i) => i.ruleId === 'directory-name-mismatch')) structScore += 3;

  dimensions.push({
    key: 'structure',
    label: 'Structure',
    score: structScore,
    maxScore: 15,
    reason:
      structScore === 15
        ? 'Well-sectioned Markdown within the 500-line recommendation and matching folder name.'
        : 'Organize with 3+ headings, stay under 500 lines, and match folder name.',
  });

  // 4. Examples (15 pts)
  let exScore = 0;
  const fencedBlocks = (body.match(/```/g) || []).length / 2;
  const hasExampleHeading = /^#{1,3}\s*.*example/im.test(body);
  if (hasExampleHeading) exScore += 7;
  if (fencedBlocks >= 2) exScore += 8;
  else if (fencedBlocks >= 1) exScore += 5;
  else if (/\binput:|output:/i.test(body)) exScore += 4;

  dimensions.push({
    key: 'examples',
    label: 'Examples',
    score: exScore,
    maxScore: 15,
    reason:
      exScore >= 12
        ? 'Includes dedicated examples with concrete formatted blocks.'
        : 'Add an Examples section with input/output code blocks.',
  });

  // 5. Reference integrity (10 pts)
  const brokenRefs = validation.issues.filter(
    (i) => i.ruleId === 'broken-local-reference' || i.ruleId === 'invalid-parent-ref'
  ).length;
  const refs = extractLocalReferences(body, parsed.bodyStartLine);
  let refScore = 10;
  if (brokenRefs > 0) refScore = Math.max(0, 10 - brokenRefs * 5);
  dimensions.push({
    key: 'references',
    label: 'Reference integrity',
    score: refScore,
    maxScore: 10,
    reason:
      brokenRefs > 0
        ? `${brokenRefs} broken or invalid local file reference(s) detected.`
        : refs.length > 0
          ? `All ${refs.length} local file reference(s) resolve inside the package.`
          : 'No broken local file references.',
  });

  // 6. Documentation & test planning (10 pts)
  let docScore = 0;
  const hasEdgeCases = /edge case|pitfall|limitation|constraint|avoid|do not/i.test(body);
  if (hasEdgeCases) docScore += 4;
  if (project.testScenarios.length >= 2) docScore += 4;
  else if (project.testScenarios.length === 1) docScore += 2;
  if (project.files.some((f) => f.category === 'references' || f.category === 'assets' || f.category === 'scripts')) {
    docScore += 2;
  } else if (body.length > 200) {
    docScore += 1;
  }
  dimensions.push({
    key: 'documentation',
    label: 'Documentation & test plan',
    score: docScore,
    maxScore: 10,
    reason:
      docScore >= 8
        ? 'Documents edge cases and includes structured test scenarios.'
        : 'Document constraints/edge cases and author at least 2 test scenarios.',
  });

  // 7. Security hygiene (10 pts)
  const secPenalty =
    security.summary.critical * 10 +
    security.summary.high * 5 +
    security.summary.medium * 2 +
    security.summary.low * 1;
  const secScore = Math.max(0, 10 - secPenalty);
  dimensions.push({
    key: 'security',
    label: 'Security findings',
    score: secScore,
    maxScore: 10,
    reason:
      secPenalty === 0
        ? 'No heuristic risk patterns flagged.'
        : `${security.findings.length} potential risk pattern(s) deducted points; review Security Scanner.`,
  });

  const totalScore = dimensions.reduce((sum, d) => sum + d.score, 0);
  const maxScore = dimensions.reduce((sum, d) => sum + d.maxScore, 0);
  const pct = (totalScore / maxScore) * 100;
  const grade: QualityScoreResult['grade'] =
    pct >= 90 ? 'A' : pct >= 80 ? 'B' : pct >= 70 ? 'C' : pct >= 60 ? 'D' : 'F';

  return {
    totalScore,
    maxScore,
    grade,
    dimensions,
    disclaimer: QUALITY_DISCLAIMER,
  };
}
