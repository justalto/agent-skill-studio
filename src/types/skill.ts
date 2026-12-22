export type RouteId =
  | 'overview'
  | 'skills'
  | 'builder'
  | 'validator'
  | 'security'
  | 'tokens'
  | 'tests'
  | 'templates'
  | 'docs'
  | 'settings';

export type SkillFileCategory = 'root' | 'scripts' | 'references' | 'assets' | 'other';

export interface SkillFile {
  /** Relative path from the skill root, e.g. "SKILL.md", "references/GUIDE.md", "scripts/check.py" */
  path: string;
  content: string;
  category: SkillFileCategory;
  /** True when the file was imported as binary or unsupported text encoding; never discarded silently */
  isBinary?: boolean;
  sizeBytes: number;
  mimeType?: string;
}

export interface SkillFrontmatter {
  name: string;
  description: string;
  license?: string;
  compatibility?: string;
  metadata?: Record<string, string>;
  'allowed-tools'?: string;
  [key: string]: unknown;
}

export interface TestScenario {
  id: string;
  name: string;
  userInput: string;
  expectedBehavior: string;
  expectedOutput: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface SkillProject {
  id: string;
  /** Folder name for the skill package (spec requires matching frontmatter.name) */
  directoryName: string;
  /** Raw SKILL.md content (source of truth for editing) */
  skillMd: string;
  /** Additional files inside scripts/, references/, assets/, or other/ */
  files: SkillFile[];
  /** Test scenarios authored for this skill */
  testScenarios: TestScenario[];
  /** Unsupported or extra notices discovered during import */
  importWarnings?: string[];
  /** Timestamp tracking */
  createdAt: string;
  updatedAt: string;
  /** Optional origin metadata */
  source?: 'created' | 'template' | 'imported' | 'sample';
  analyzedAt?: string;
  /** Cached summary fields updated on analysis */
  lastErrorCount?: number;
  lastWarningCount?: number;
  lastQualityScore?: number;
  lastSecurityRiskCount?: number;
}

export type ValidationSeverity = 'passed' | 'info' | 'warning' | 'error';

export type EditorSectionTarget =
  | 'frontmatter'
  | 'name'
  | 'description'
  | 'license'
  | 'compatibility'
  | 'metadata'
  | 'allowed-tools'
  | 'body'
  | 'files';

export interface ValidationIssue {
  id: string;
  ruleId: string;
  severity: ValidationSeverity;
  title: string;
  location: string;
  line?: number;
  explanation: string;
  suggestion: string;
  target: EditorSectionTarget;
  filePath?: string;
}

export interface ValidationResult {
  isValid: boolean;
  passedCount: number;
  infoCount: number;
  warningCount: number;
  errorCount: number;
  issues: ValidationIssue[];
  parsedFrontmatter: SkillFrontmatter | null;
  body: string;
  frontmatterLineCount: number;
}

export type SecuritySeverity = 'low' | 'medium' | 'high' | 'critical';

export type SecurityCategory =
  | 'exposed-secret'
  | 'credential-pattern'
  | 'dangerous-shell'
  | 'file-deletion'
  | 'network-access'
  | 'prompt-injection'
  | 'risky-script';

export interface SecurityFinding {
  id: string;
  ruleId: string;
  category: SecurityCategory;
  severity: SecuritySeverity;
  title: string;
  filePath: string;
  line: number;
  snippet: string;
  explanation: string;
  recommendation: string;
}

export interface SecurityScanResult {
  findings: SecurityFinding[];
  filesScanned: number;
  linesScanned: number;
  summary: Record<SecuritySeverity, number>;
  disclaimer: string;
}

export interface SectionTokenBreakdown {
  name: string;
  tokens: number;
  characters: number;
  words: number;
  sharePercent: number;
}

export interface TokenAnalysisResult {
  totalTokens: number;
  frontmatterTokens: number;
  bodyTokens: number;
  resourceTokens: number;
  characters: number;
  words: number;
  lines: number;
  markdownSizeBytes: number;
  totalPackageBytes: number;
  sections: SectionTokenBreakdown[];
  contextUsage: Array<{
    windowLabel: string;
    windowSize: number;
    percent: number;
  }>;
  progressiveDisclosure: {
    discoveryTokens: number;
    activationTokens: number;
    recommendedMaxActivation: number;
    withinBudget: boolean;
  };
  methodology: string;
}

export interface QualityDimension {
  key: string;
  label: string;
  score: number;
  maxScore: number;
  reason: string;
}

export interface QualityScoreResult {
  totalScore: number;
  maxScore: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  dimensions: QualityDimension[];
  disclaimer: string;
}

export interface ActivityEvent {
  id: string;
  type: 'created' | 'updated' | 'imported' | 'validated' | 'scanned' | 'exported' | 'deleted' | 'template';
  skillId?: string;
  skillName: string;
  summary: string;
  timestamp: string;
}

export interface AppSettings {
  theme: 'dark' | 'light';
  defaultLicense: string;
  autoSaveDelayMs: number;
  defaultAuthor: string;
  showStarBanner: boolean;
  defaultContextWindow: number;
}

export interface CompatibilityProfile {
  id: string;
  name: string;
  vendor: string;
  directoryHint: string;
  supportsScripts: boolean;
  supportsReferences: boolean;
  supportsAllowedTools: 'yes' | 'partial' | 'experimental';
  notes: string;
  verifiedSource: string;
}

export interface SkillTemplate {
  id: string;
  title: string;
  category: string;
  summary: string;
  tags: string[];
  directoryName: string;
  skillMd: string;
  files: SkillFile[];
  sampleScenarios: Array<Omit<TestScenario, 'id' | 'createdAt' | 'updatedAt'>>;
}

export interface ImportParseResult {
  directoryName: string;
  skillMd: string;
  files: SkillFile[];
  warnings: string[];
  errors: string[];
  discoveredPaths: string[];
}
