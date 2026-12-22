import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Info,
  Download,
  ArrowUpRight,
  ExternalLink,
} from 'lucide-react';
import { Card, EmptyState } from '../components/ui/Primitives';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import type { RouteId, SkillProject, ValidationIssue, ValidationSeverity } from '../types/skill';
import { validateSkill } from '../core/validator';
import { calculateQualityScore } from '../core/qualityScore';
import {
  downloadValidationReportJson,
  downloadValidationReportMarkdown,
} from '../core/exporter';

export function ValidatorView({
  skill,
  onJumpToEditor,
  onNavigate,
  onNotify,
}: {
  skill: SkillProject | null;
  onJumpToEditor: (target: { filePath?: string; line?: number }) => void;
  onNavigate: (route: RouteId) => void;
  onNotify: (msg: string) => void;
}) {
  const [filter, setFilter] = useState<'all' | ValidationSeverity>('all');

  const result = useMemo(() => (skill ? validateSkill(skill) : null), [skill]);
  const quality = useMemo(
    () => (skill && result ? calculateQualityScore(skill, result) : null),
    [skill, result]
  );

  if (!skill || !result || !quality) {
    return (
      <div className="mx-auto max-w-3xl py-10">
        <EmptyState
          icon={<CheckCircle2 className="h-5 w-5" />}
          title="Select a skill to validate"
          description="Choose a skill from My Skills or create a new one to check it against the Agent Skills specification."
          action={
            <Button variant="primary" size="sm" onClick={() => onNavigate('skills')}>
              Open My Skills
            </Button>
          }
        />
      </div>
    );
  }

  const filteredIssues = result.issues.filter(
    (issue) => filter === 'all' || issue.severity === filter
  );

  const severityMeta: Record<
    ValidationSeverity,
    { label: string; icon: typeof CheckCircle2; tone: string; badge: 'success' | 'danger' | 'warning' | 'info' }
  > = {
    passed: { label: 'Passed', icon: CheckCircle2, tone: 'text-success', badge: 'success' },
    error: { label: 'Error', icon: XCircle, tone: 'text-danger', badge: 'danger' },
    warning: { label: 'Warning', icon: AlertTriangle, tone: 'text-warning', badge: 'warning' },
    info: { label: 'Info', icon: Info, tone: 'text-info', badge: 'info' },
  };

  const handleIssueClick = (issue: ValidationIssue) => {
    onJumpToEditor({ filePath: issue.filePath ?? 'SKILL.md', line: issue.line ?? 1 });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 animate-view">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-border-subtle pb-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-semibold tracking-tight text-fg">Skill Validator</h1>
            <Badge variant={result.isValid ? 'success' : 'danger'}>
              {result.isValid ? 'Spec Compliant' : `${result.errorCount} Error(s)`}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-fg-secondary">
            Validating <code className="font-mono text-fg">{skill.directoryName}/</code> against the{' '}
            <a
              href="https://agentskills.io/specification"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-0.5 text-accent hover:underline"
            >
              Agent Skills specification
              <ExternalLink className="h-3 w-3" />
            </a>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              downloadValidationReportMarkdown(skill, result);
              onNotify('Downloaded validation report (.md)');
            }}
          >
            <Download className="h-3.5 w-3.5" /> Export MD
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              downloadValidationReportJson(skill, result);
              onNotify('Downloaded validation report (.json)');
            }}
          >
            <Download className="h-3.5 w-3.5" /> Export JSON
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {([
          { key: 'passed', count: result.passedCount, label: 'Passed', tone: 'text-success' },
          { key: 'error', count: result.errorCount, label: 'Errors', tone: 'text-danger' },
          { key: 'warning', count: result.warningCount, label: 'Warnings', tone: 'text-warning' },
          { key: 'info', count: result.infoCount, label: 'Informational', tone: 'text-info' },
        ] as const).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(filter === item.key ? 'all' : item.key)}
            className={`rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
              filter === item.key
                ? 'border-accent bg-elevated'
                : 'border-border-subtle bg-elevated hover:border-border-strong'
            }`}
          >
            <div className="text-xs text-fg-secondary">{item.label}</div>
            <div className={`mt-1 font-mono text-2xl font-semibold ${item.tone}`}>{item.count}</div>
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 rounded-md border border-border-subtle bg-surface p-0.5">
          {(['all', 'error', 'warning', 'info', 'passed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded px-2.5 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                filter === tab ? 'bg-hover text-fg' : 'text-fg-muted hover:text-fg'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-fg-muted">Click any finding to jump into the editor</span>
      </div>

      {/* Findings List */}
      <div className="space-y-2">
        {filteredIssues.length === 0 ? (
          <Card className="p-8 text-center text-xs text-fg-muted">
            No findings in the "{filter}" category.
          </Card>
        ) : (
          filteredIssues.map((issue) => {
            const meta = severityMeta[issue.severity];
            const Icon = meta.icon;
            return (
              <button
                key={issue.id}
                type="button"
                onClick={() => handleIssueClick(issue)}
                className="group flex w-full items-start justify-between gap-4 rounded-lg border border-border-subtle bg-elevated p-4 text-left transition-colors hover:border-border-strong hover:bg-hover/40 cursor-pointer"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${meta.tone}`} />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-fg">{issue.title}</span>
                      <Badge variant={meta.badge}>{meta.label}</Badge>
                      <code className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[10.5px] text-fg-muted border border-border-subtle">
                        {issue.location}
                      </code>
                    </div>
                    <p className="text-xs leading-relaxed text-fg-secondary">{issue.explanation}</p>
                    {issue.severity !== 'passed' && (
                      <p className="text-xs text-fg-muted">
                        <strong className="text-fg-secondary font-medium">Suggested fix:</strong>{' '}
                        {issue.suggestion}
                      </p>
                    )}
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-fg-muted opacity-0 transition-opacity group-hover:opacity-100" />
              </button>
            );
          })
        )}
      </div>

      {/* Transparent Quality Score Breakdown */}
      <Card className="p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border-subtle pb-4">
          <div>
            <h2 className="text-sm font-semibold text-fg">Rule-Based Quality Breakdown</h2>
            <p className="mt-0.5 text-[11px] text-fg-muted">{quality.disclaimer}</p>
          </div>
          <div className="flex items-baseline gap-2 shrink-0">
            <span className="font-mono text-2xl font-semibold text-fg">{quality.totalScore}</span>
            <span className="text-xs text-fg-muted">/ {quality.maxScore}</span>
            <Badge variant={quality.totalScore >= 80 ? 'success' : quality.totalScore >= 60 ? 'warning' : 'danger'}>
              Grade {quality.grade}
            </Badge>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {quality.dimensions.map((dim) => {
            const pct = Math.round((dim.score / dim.maxScore) * 100);
            return (
              <div key={dim.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-fg">{dim.label}</span>
                  <span className="font-mono text-fg-secondary">
                    {dim.score}/{dim.maxScore}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-hover">
                  <div
                    className={`h-full rounded-full transition-all ${
                      pct >= 80 ? 'bg-success' : pct >= 50 ? 'bg-warning' : 'bg-danger'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-[11px] text-fg-muted">{dim.reason}</p>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
