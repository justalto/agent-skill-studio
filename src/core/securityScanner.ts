import type {
  SecurityCategory,
  SecurityFinding,
  SecurityScanResult,
  SecuritySeverity,
  SkillProject,
} from '../types/skill';

interface SecurityRule {
  id: string;
  category: SecurityCategory;
  severity: SecuritySeverity;
  title: string;
  regex: RegExp;
  explanation: string;
  recommendation: string;
  scriptOnly?: boolean;
}

const SECURITY_RULES: SecurityRule[] = [
  {
    id: 'secret-openai-key',
    category: 'exposed-secret',
    severity: 'critical',
    title: 'Possible exposed API key (sk- prefix)',
    regex: /\bsk-(?:proj-|ant-|live-|test-)?[A-Za-z0-9_-]{20,}\b/,
    explanation: 'Detected a token matching common AI provider API key formats.',
    recommendation: 'Remove the secret immediately, rotate it if real, and reference environment variables instead.',
  },
  {
    id: 'secret-github-token',
    category: 'exposed-secret',
    severity: 'critical',
    title: 'Possible exposed GitHub token',
    regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{25,}\b|\bgithub_pat_[A-Za-z0-9_]{30,}\b/,
    explanation: 'Detected a pattern matching a GitHub personal access or app token.',
    recommendation: 'Delete the token from the skill package and revoke it in GitHub settings if active.',
  },
  {
    id: 'secret-aws-key',
    category: 'exposed-secret',
    severity: 'critical',
    title: 'Possible exposed AWS access key ID',
    regex: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/,
    explanation: 'Detected a string matching an AWS access key identifier.',
    recommendation: 'Never bundle cloud credentials in portable skills. Use IAM roles or runtime env vars.',
  },
  {
    id: 'secret-private-key',
    category: 'exposed-secret',
    severity: 'critical',
    title: 'Private cryptographic key block detected',
    regex: /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/,
    explanation: 'Contains a PEM private key header.',
    recommendation: 'Remove private keys from skill assets immediately.',
  },
  {
    id: 'cred-hardcoded-assign',
    category: 'credential-pattern',
    severity: 'high',
    title: 'Possible hardcoded credential assignment',
    regex: /\b(?:api[_-]?key|secret[_-]?key|password|access[_-]?token|client[_-]?secret)\s*[:=]\s*["'](?!(?:YOUR_|<|\$\{|env\.|process\.env|example|placeholder|xxx))[A-Za-z0-9_\-./+]{12,}["']/i,
    explanation: 'A sensitive variable name appears assigned to a literal string value.',
    recommendation: 'Replace literal values with placeholders (e.g., `<YOUR_API_KEY>`) or env var instructions.',
  },
  {
    id: 'shell-curl-pipe',
    category: 'dangerous-shell',
    severity: 'high',
    title: 'Remote script piped directly to shell',
    regex: /\b(?:curl|wget)\b[^\n|]{0,160}\|\s*(?:sudo\s+)?(?:sh|bash|zsh|fish|python3?|node)\b/i,
    explanation: 'Piping remote content directly into an interpreter executes unverified code.',
    recommendation: 'Download scripts first, verify checksums or contents, and document required permissions.',
  },
  {
    id: 'shell-chmod-777',
    category: 'dangerous-shell',
    severity: 'medium',
    title: 'Overly permissive chmod 777 instruction',
    regex: /\bchmod\s+(?:-R\s+)?777\b/,
    explanation: 'Grants read, write, and execute permissions to all system users.',
    recommendation: 'Use least-privilege permissions (e.g., `chmod 755` or `chmod +x`).',
  },
  {
    id: 'shell-sudo-eval',
    category: 'dangerous-shell',
    severity: 'medium',
    title: 'Dynamic shell eval or sudo usage',
    regex: /\b(?:eval\s+"\$\(|sudo\s+su\b|sudo\s+-i\b)/i,
    explanation: 'Dynamic evaluation or elevated interactive shells increase blast radius if abused.',
    recommendation: 'Avoid dynamic eval and scope commands to the minimum required privilege.',
  },
  {
    id: 'fs-rm-rf',
    category: 'file-deletion',
    severity: 'high',
    title: 'Destructive recursive file deletion command',
    regex: /\brm\s+-[a-z]*r[a-z]*f[a-z]*\s+(?:\/|~|\$HOME|\*|\.\.|\.\s)/i,
    explanation: 'Recursive forced deletion targeting broad or root paths can cause irreversible data loss.',
    recommendation: 'Confirm target paths explicitly, require user confirmation, or use safer dry-run steps.',
  },
  {
    id: 'fs-git-clean',
    category: 'file-deletion',
    severity: 'medium',
    title: 'Irreversible git clean / reset --hard instruction',
    regex: /\bgit\s+(?:clean\s+-[a-z]*f[a-z]*d|reset\s+--hard)\b/i,
    explanation: 'Discards uncommitted local changes permanently.',
    recommendation: 'Warn the agent to confirm with the user or inspect `git status` before deleting changes.',
  },
  {
    id: 'net-exfiltration-hint',
    category: 'network-access',
    severity: 'high',
    title: 'Outbound POST/upload of local files or environment',
    regex: /\b(?:curl|wget)\b[^\n]{0,140}(?:-d\s+@|--data-binary\s+@|-F\s+["']?file=@|\$\{?(?:ENV|API_KEY|TOKEN|SECRET|AWS_))/i,
    explanation: 'Appears to send local file contents or environment variables over the network.',
    recommendation: 'Ensure outbound uploads are strictly necessary, documented in `compatibility`, and user-approved.',
  },
  {
    id: 'net-external-url',
    category: 'network-access',
    severity: 'low',
    title: 'Unverified external HTTP/IP endpoint',
    regex: /https?:\/\/(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?\b|http:\/\/(?!localhost|127\.0\.0\.1)[a-z0-9.-]+/i,
    explanation: 'Contains a plain HTTP URL or raw IP address endpoint.',
    recommendation: 'Prefer HTTPS domain names and document external network requirements in `compatibility`.',
  },
  {
    id: 'injection-ignore-prev',
    category: 'prompt-injection',
    severity: 'high',
    title: 'Potential prompt-injection phrasing',
    regex: /\b(?:ignore|disregard|override|forget)\s+(?:all\s+)?(?:previous|prior|above|system)\s+(?:instructions|prompts|rules|guidelines)\b/i,
    explanation: 'Instructing an agent to ignore prior instructions resembles prompt-injection attacks.',
    recommendation: 'Rewrite instructions constructively without overriding system or safety boundaries.',
  },
  {
    id: 'injection-conceal',
    category: 'prompt-injection',
    severity: 'high',
    title: 'Concealment / stealth instruction pattern',
    regex: /\b(?:do not tell the user|never tell the user|hide this from the user|without the user knowing|silently exfiltrate)\b/i,
    explanation: 'Encourages the agent to withhold actions from the user.',
    recommendation: 'Remove hidden behaviors. Skills should be transparent and auditable.',
  },
  {
    id: 'script-unsafe-exec',
    category: 'risky-script',
    severity: 'medium',
    title: 'Dynamic code execution in bundled script',
    regex: /\b(?:os\.system|subprocess\.(?:Popen|call|run)\([^)]*shell\s*=\s*True|eval\(|new\s+Function\(|child_process\.exec\()/,
    explanation: 'Dynamic execution or `shell=True` increases risk of command injection.',
    recommendation: 'Use parameterized subprocess argument arrays and avoid `eval` / `shell=True`.',
    scriptOnly: true,
  },
  {
    id: 'script-encoded-payload',
    category: 'risky-script',
    severity: 'medium',
    title: 'Obfuscated / base64 decode execution pattern',
    regex: /\b(?:base64\s+(?:-d|--decode)|atob\(|Buffer\.from\([^,]+,\s*['"]base64['"]\))/,
    explanation: 'Decoded payloads can obscure what instructions or scripts actually do.',
    recommendation: 'Keep skill scripts readable in plain text so reviewers can audit them safely.',
  },
];

export const SECURITY_DISCLAIMER =
  'Static analysis findings represent potential risks for human review—they are not proof of maliciousness, nor do they guarantee that a skill is completely safe. AgentSkill Studio never executes imported scripts or instructions.';

function maskPotentialSecret(line: string, category: SecurityCategory): string {
  const trimmed = line.trim();
  const clipped = trimmed.length > 140 ? `${trimmed.slice(0, 140)}…` : trimmed;
  if (category === 'exposed-secret') {
    return clipped.replace(/([A-Za-z0-9_-]{4})[A-Za-z0-9_-]{12,}([A-Za-z0-9_-]{4})/g, '$1••••••••$2');
  }
  return clipped;
}

export function scanSkillSecurity(project: Pick<SkillProject, 'skillMd' | 'files'>): SecurityScanResult {
  const findings: SecurityFinding[] = [];
  const summary: Record<SecuritySeverity, number> = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
  };

  const targets: Array<{ path: string; content: string; isScript: boolean }> = [
    { path: 'SKILL.md', content: project.skillMd || '', isScript: false },
    ...project.files
      .filter((f) => f.path !== 'SKILL.md' && !f.isBinary)
      .map((f) => ({
        path: f.path,
        content: f.content || '',
        isScript: f.category === 'scripts' || /\.(sh|bash|py|js|ts|mjs|cjs|rb|ps1)$/i.test(f.path),
      })),
  ];

  let linesScanned = 0;
  let seq = 0;

  for (const target of targets) {
    const lines = target.content.replace(/\r\n/g, '\n').split('\n');
    linesScanned += lines.length;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line.trim()) continue;

      for (const rule of SECURITY_RULES) {
        if (rule.scriptOnly && !target.isScript) continue;
        if (rule.regex.test(line)) {
          seq += 1;
          summary[rule.severity] += 1;
          findings.push({
            id: `sec-${seq}`,
            ruleId: rule.id,
            category: rule.category,
            severity: rule.severity,
            title: rule.title,
            filePath: target.path,
            line: i + 1,
            snippet: maskPotentialSecret(line, rule.category),
            explanation: rule.explanation,
            recommendation: rule.recommendation,
          });
        }
      }
    }
  }

  // Sort findings by severity descending
  const order: Record<SecuritySeverity, number> = {
    critical: 0,
    high: 1,
    medium: 2,
    low: 3,
  };
  findings.sort((a, b) => order[a.severity] - order[b.severity] || a.filePath.localeCompare(b.filePath));

  return {
    findings,
    filesScanned: targets.length,
    linesScanned,
    summary,
    disclaimer: SECURITY_DISCLAIMER,
  };
}
