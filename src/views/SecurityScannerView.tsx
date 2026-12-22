import { useMemo, useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Info,
  ArrowUpRight,
  Lock,
} from 'lucide-react';
import { Card, EmptyState } from '../components/ui/Primitives';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import type { RouteId, SecuritySeverity, SkillProject } from '../types/skill';
import { scanSkillSecurity } from '../core/securityScanner';

export function SecurityScannerView({
  skill,
  onJumpToEditor,
  onNavigate,
}: {
  skill: SkillProject | null;
  onJumpToEditor: (target: { filePath?: string; line?: number }) => void;
  onNavigate: (route: RouteId) => void;
}) {
  const [severityFilter, setSeverityFilter] = useState<'all' | SecuritySeverity>('all');

  const scan = useMemo(() => (skill ? scanSkillSecurity(skill) : null), [skill]);

  if (!skill || !scan) {
    return (
      <div className="mx-auto max-w-3xl py-10">
        <EmptyState
          icon={<ShieldCheck className="h-5 w-5" />}
          title="Select a skill to scan"
          description="Run browser-only static analysis to surface potential secrets, dangerous commands, or prompt-injection phrasing."
          action={
            <Button variant="primary" size="sm" onClick={() => onNavigate('skills')}>
              Open My Skills
            </Button>
          }
        />
      </div>
    );
  }

  const filtered = scan.findings.filter(
    (f) => severityFilter === 'all' || f.severity === severityFilter
  );

  const badgeVariant: Record<SecuritySeverity, 'danger' | 'warning' | 'info' | 'neutral'> = {
    critical: 'danger',
    high: 'danger',
    medium: 'warning',
    low: 'info',
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 animate-view">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-border-subtle pb-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-semibold tracking-tight text-fg">Security Scanner</h1>
            <Badge variant={scan.findings.length === 0 ? 'success' : 'warning'}>
              {scan.findings.length === 0
                ? 'No patterns flagged'
                : `${scan.findings.length} potential risk(s)`}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-fg-secondary">
            Browser-based static inspection of <code className="font-mono text-fg">{skill.directoryName}/</code> —{' '}
            {scan.filesScanned} file(s), {scan.linesScanned} line(s) scanned.
          </p>
        </div>
        <div className="flex items-center gap-1.5 rounded-md border border-border-subtle bg-elevated px-2.5 py-1.5 text-[11px] text-fg-secondary">
          <Lock className="h-3.5 w-3.5 text-success" />
          <span>Static only · zero code execution</span>
        </div>
      </div>

      {/* Transparent Disclaimer */}
      <div className="flex items-start gap-3 rounded-lg border border-border-strong bg-surface p-3.5 text-xs leading-relaxed text-fg-secondary">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
        <p>{scan.disclaimer}</p>
      </div>

      {/* Severity Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {([
          { key: 'critical', label: 'Critical', tone: 'text-danger' },
          { key: 'high', label: 'High', tone: 'text-danger' },
          { key: 'medium', label: 'Medium', tone: 'text-warning' },
          { key: 'low', label: 'Low', tone: 'text-info' },
        ] as const).map((sev) => (
          <button
            key={sev.key}
            type="button"
            onClick={() => setSeverityFilter(severityFilter === sev.key ? 'all' : sev.key)}
            className={`rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
              severityFilter === sev.key
                ? 'border-accent bg-elevated'
                : 'border-border-subtle bg-elevated hover:border-border-strong'
            }`}
          >
            <div className="text-xs text-fg-secondary">{sev.label}</div>
            <div className={`mt-1 font-mono text-2xl font-semibold ${scan.summary[sev.key] > 0 ? sev.tone : 'text-fg-muted'}`}>
              {scan.summary[sev.key]}
            </div>
          </button>
        ))}
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <Card className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-success-subtle text-success">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-semibold text-fg">
            {scan.findings.length === 0
              ? 'No heuristic risk patterns detected'
              : `No ${severityFilter} severity findings`}
          </h3>
          <p className="mt-1 max-w-md text-xs text-fg-muted">
            Always review third-party skills and bundled scripts manually before enabling them in an agent environment.
          </p>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((finding) => (
            <button
              key={finding.id}
              type="button"
              onClick={() =>
                onJumpToEditor({ filePath: finding.filePath, line: finding.line })
              }
              className="group w-full rounded-lg border border-border-subtle bg-elevated p-4 text-left transition-colors hover:border-border-strong hover:bg-hover/30 cursor-pointer"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  {finding.severity === 'critical' || finding.severity === 'high' ? (
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                  )}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-fg">{finding.title}</span>
                      <Badge variant={badgeVariant[finding.severity]}>{finding.severity}</Badge>
                      <Badge variant="neutral">{finding.category}</Badge>
                      <code className="rounded border border-border-subtle bg-canvas px-1.5 py-0.5 font-mono text-[10.5px] text-fg-muted">
                        {finding.filePath}:{finding.line}
                      </code>
                    </div>
                    <pre className="overflow-x-auto rounded-md border border-border-subtle bg-canvas px-3 py-2 font-mono text-[11.5px] text-fg-secondary">
                      {finding.snippet}
                    </pre>
                    <p className="text-xs text-fg-secondary">{finding.explanation}</p>
                    <p className="text-xs text-fg-muted">
                      <strong className="text-fg-secondary font-medium">Recommendation:</strong>{' '}
                      {finding.recommendation}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-fg-muted opacity-0 group-hover:opacity-100" />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
