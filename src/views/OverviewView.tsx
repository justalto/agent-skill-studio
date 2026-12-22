import {
  Plus,
  Upload,
  CheckCircle2,
  LayoutGrid,
  ArrowRight,
  AlertTriangle,
  XCircle,
  FolderKanban,
  Activity,
  Sparkles,
  FileCode2,
} from 'lucide-react';
import { Card } from '../components/ui/Primitives';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import type { ActivityEvent, RouteId, SkillProject } from '../types/skill';
import { validateSkill } from '../core/validator';
import { scanSkillSecurity } from '../core/securityScanner';
import { calculateQualityScore } from '../core/qualityScore';
import { formatRelativeTime } from '../lib/utils';
import { parseSkillMd } from '../core/skillParser';

export function OverviewView({
  skills,
  activity,
  onNavigate,
  onNewSkill,
  onOpenImport,
  onSelectSkill,
}: {
  skills: SkillProject[];
  activity: ActivityEvent[];
  onNavigate: (route: RouteId) => void;
  onNewSkill: () => void;
  onOpenImport: () => void;
  onSelectSkill: (id: string) => void;
}) {
  // Compute genuine live statistics directly from persisted skills
  const computed = skills.map((skill) => {
    const validation = validateSkill(skill);
    const security = scanSkillSecurity(skill);
    const quality = calculateQualityScore(skill, validation, security);
    const parsed = parseSkillMd(skill.skillMd);
    return { skill, validation, security, quality, parsed };
  });

  const totalSkills = skills.length;
  const analyzedCount = skills.filter((s) => Boolean(s.analyzedAt)).length;
  const totalErrors = computed.reduce((sum, item) => sum + item.validation.errorCount, 0);
  const totalWarnings = computed.reduce((sum, item) => sum + item.validation.warningCount, 0);

  const statCards = [
    {
      label: 'Total skills created',
      value: totalSkills,
      icon: FolderKanban,
      hint: totalSkills === 0 ? 'Create or import your first skill' : 'Stored locally in IndexedDB',
      tone: 'text-fg',
    },
    {
      label: 'Skills analyzed',
      value: analyzedCount,
      icon: Sparkles,
      hint: 'Validated & scanned locally',
      tone: 'text-accent',
    },
    {
      label: 'Validation errors',
      value: totalErrors,
      icon: XCircle,
      hint: totalErrors === 0 ? 'All packages error-free' : 'Click Validator to fix',
      tone: totalErrors > 0 ? 'text-danger' : 'text-success',
    },
    {
      label: 'Warnings',
      value: totalWarnings,
      icon: AlertTriangle,
      hint: 'Recommendations & spec hints',
      tone: totalWarnings > 0 ? 'text-warning' : 'text-fg-secondary',
    },
  ];

  const quickActions = [
    {
      title: 'Create New Skill',
      desc: 'Start with valid YAML frontmatter and split-screen Markdown preview.',
      icon: Plus,
      onClick: onNewSkill,
    },
    {
      title: 'Import Existing Skill',
      desc: 'Load a SKILL.md, .zip archive, folder, or paste Markdown locally.',
      icon: Upload,
      onClick: onOpenImport,
    },
    {
      title: 'Validate Skill',
      desc: 'Run Agent Skills specification checks with clickable jump-to-line fixes.',
      icon: CheckCircle2,
      onClick: () => onNavigate('validator'),
    },
    {
      title: 'Explore Templates',
      desc: 'Customize 8 structured templates across coding, SEO, docs, and data.',
      icon: LayoutGrid,
      onClick: () => onNavigate('templates'),
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-view">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-border-subtle pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-fg">
            Build better AI agent skills.
          </h1>
          <p className="mt-1 text-sm text-fg-secondary">
            Create, validate and improve portable skills for your AI coding agents.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={onOpenImport}>
            <Upload className="h-3.5 w-3.5" />
            Import
          </Button>
          <Button variant="primary" size="sm" onClick={onNewSkill}>
            <Plus className="h-3.5 w-3.5" />
            New Skill
          </Button>
        </div>
      </div>

      {/* Live Metrics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-fg-secondary">{stat.label}</span>
                <Icon className="h-4 w-4 text-fg-muted" />
              </div>
              <div className={`mt-2 font-mono text-2xl font-semibold tracking-tight ${stat.tone}`}>
                {stat.value}
              </div>
              <p className="mt-1 text-[11px] text-fg-muted">{stat.hint}</p>
            </Card>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-fg-muted">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.title}
                type="button"
                onClick={action.onClick}
                className="group flex flex-col items-start rounded-lg border border-border-subtle bg-elevated p-4 text-left transition-all hover:border-border-strong hover:bg-hover cursor-pointer"
              >
                <div className="flex w-full items-center justify-between">
                  <div className="flex h-8 w-8 items-center justify-center rounded-md border border-border-subtle bg-canvas text-fg-secondary group-hover:text-accent transition-colors">
                    <Icon className="h-4 w-4" />
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-fg-muted opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                </div>
                <h3 className="mt-3 text-sm font-medium text-fg">{action.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-fg-muted">{action.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Recent Projects + Recent Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 overflow-hidden">
          <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3">
            <h2 className="text-sm font-semibold text-fg">Recent Projects</h2>
            <button
              type="button"
              onClick={() => onNavigate('skills')}
              className="text-xs text-fg-muted hover:text-fg transition-colors cursor-pointer"
            >
              View all →
            </button>
          </div>
          {computed.length === 0 ? (
            <div className="px-4 py-12 text-center text-xs text-fg-muted">
              No skills yet. Create a skill or start from a template.
            </div>
          ) : (
            <div className="divide-y divide-border-subtle">
              {computed.slice(0, 5).map(({ skill, validation, quality, parsed }) => (
                <button
                  key={skill.id}
                  type="button"
                  onClick={() => {
                    onSelectSkill(skill.id);
                    onNavigate('builder');
                  }}
                  className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-hover/60 transition-colors cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <FileCode2 className="h-3.5 w-3.5 shrink-0 text-accent" />
                      <span className="truncate font-mono text-xs font-medium text-fg">
                        {skill.directoryName}
                      </span>
                      {skill.source === 'sample' && (
                        <Badge variant="neutral">sample</Badge>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-fg-muted">
                      {parsed.frontmatter?.description || 'Missing description'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant={validation.errorCount === 0 ? 'success' : 'danger'}>
                      {validation.errorCount === 0 ? 'Valid' : `${validation.errorCount} err`}
                    </Badge>
                    <span
                      className="hidden sm:inline-block rounded border border-border-subtle bg-canvas px-1.5 py-0.5 font-mono text-[11px] font-medium text-fg-secondary"
                      title="Heuristic quality score (not official certification)"
                    >
                      {quality.totalScore}
                    </span>
                    <span className="hidden md:inline-block w-14 text-right text-[11px] text-fg-muted">
                      {formatRelativeTime(skill.updatedAt)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-fg">
              <Activity className="h-3.5 w-3.5 text-fg-muted" />
              Recent Activity
            </h2>
          </div>
          {activity.length === 0 ? (
            <div className="px-4 py-12 text-center text-xs text-fg-muted">
              Actions you take in this workspace appear here.
            </div>
          ) : (
            <div className="divide-y divide-border-subtle">
              {activity.slice(0, 7).map((item) => (
                <div key={item.id} className="px-4 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-[11px] font-medium text-fg">
                      {item.skillName}
                    </span>
                    <span className="shrink-0 text-[10px] text-fg-muted">
                      {formatRelativeTime(item.timestamp)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11.5px] text-fg-secondary">{item.summary}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
