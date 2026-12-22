import { useMemo, useState } from 'react';
import {
  Plus,
  Upload,
  Search,
  Copy,
  Download,
  Trash2,
  Code2,
  CheckCircle2,
  FolderKanban,
} from 'lucide-react';
import { Card, Input, EmptyState } from '../components/ui/Primitives';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import type { RouteId, SkillProject } from '../types/skill';
import { validateSkill } from '../core/validator';
import { scanSkillSecurity } from '../core/securityScanner';
import { calculateQualityScore } from '../core/qualityScore';
import { parseSkillMd } from '../core/skillParser';
import { downloadSkillZip } from '../core/exporter';
import { formatRelativeTime } from '../lib/utils';

export function MySkillsView({
  skills,
  activeSkillId,
  onSelectSkill,
  onNavigate,
  onNewSkill,
  onOpenImport,
  onDuplicateSkill,
  onDeleteSkill,
  onNotify,
}: {
  skills: SkillProject[];
  activeSkillId: string | null;
  onSelectSkill: (id: string) => void;
  onNavigate: (route: RouteId) => void;
  onNewSkill: () => void;
  onOpenImport: () => void;
  onDuplicateSkill: (id: string) => void;
  onDeleteSkill: (id: string) => void;
  onNotify: (msg: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'valid' | 'errors'>('all');

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return skills
      .map((skill) => {
        const validation = validateSkill(skill);
        const security = scanSkillSecurity(skill);
        const quality = calculateQualityScore(skill, validation, security);
        const parsed = parseSkillMd(skill.skillMd);
        return { skill, validation, security, quality, parsed };
      })
      .filter(({ skill, validation, parsed }) => {
        if (filter === 'valid' && validation.errorCount > 0) return false;
        if (filter === 'errors' && validation.errorCount === 0) return false;
        if (!q) return true;
        return (
          skill.directoryName.toLowerCase().includes(q) ||
          (parsed.frontmatter?.description || '').toLowerCase().includes(q)
        );
      });
  }, [skills, search, filter]);

  return (
    <div className="mx-auto max-w-6xl space-y-5 animate-view">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-border-subtle pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-fg">My Skills</h1>
          <p className="mt-1 text-xs text-fg-secondary">
            Manage all local skill packages saved inside your browser's IndexedDB.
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

      {/* Filters */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-fg-muted" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter skills by name or description…"
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-1 rounded-md border border-border-subtle bg-surface p-0.5 self-start">
          {(['all', 'valid', 'errors'] as const).map((tab) => (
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
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title={skills.length === 0 ? 'No skills created yet' : 'No skills match your filters'}
          description={
            skills.length === 0
              ? 'Create a new portable Agent Skill, import an existing ZIP package, or start from one of the 8 built-in templates.'
              : 'Try clearing your search text or changing the status filter.'
          }
          action={
            skills.length === 0 ? (
              <>
                <Button variant="primary" size="sm" onClick={onNewSkill}>
                  <Plus className="h-3.5 w-3.5" /> Create New Skill
                </Button>
                <Button variant="secondary" size="sm" onClick={() => onNavigate('templates')}>
                  Explore Templates
                </Button>
              </>
            ) : (
              <Button variant="secondary" size="sm" onClick={() => { setSearch(''); setFilter('all'); }}>
                Reset Filters
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {rows.map(({ skill, validation, security, quality, parsed }) => {
            const isActive = skill.id === activeSkillId;
            return (
              <Card
                key={skill.id}
                className={`flex flex-col justify-between p-4 transition-colors ${
                  isActive ? 'border-accent/50' : 'hover:border-border-strong'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="truncate font-mono text-sm font-semibold text-fg">
                          {skill.directoryName}
                        </span>
                        {isActive && <Badge variant="info">active</Badge>}
                        {skill.source && skill.source !== 'created' && (
                          <Badge variant="neutral">{skill.source}</Badge>
                        )}
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-fg-secondary">
                        {parsed.frontmatter?.description || 'No description provided in frontmatter.'}
                      </p>
                    </div>
                    <div
                      className="shrink-0 rounded-md border border-border-subtle bg-canvas px-2 py-1 text-center"
                      title="Rule-based quality score (not official certification)"
                    >
                      <div className="font-mono text-xs font-semibold text-fg">{quality.totalScore}</div>
                      <div className="text-[9px] uppercase tracking-wider text-fg-muted">score</div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <Badge variant={validation.errorCount === 0 ? 'success' : 'danger'}>
                      {validation.errorCount === 0
                        ? 'Spec Valid'
                        : `${validation.errorCount} error(s)`}
                    </Badge>
                    {validation.warningCount > 0 && (
                      <Badge variant="warning">{validation.warningCount} warn</Badge>
                    )}
                    {security.findings.length > 0 && (
                      <Badge variant="warning">{security.findings.length} risk flag(s)</Badge>
                    )}
                    <Badge variant="neutral">{skill.files.length + 1} file(s)</Badge>
                    <Badge variant="neutral">{skill.testScenarios.length} test(s)</Badge>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3">
                  <span className="text-[11px] text-fg-muted">
                    Updated {formatRelativeTime(skill.updatedAt)}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="secondary"
                      size="xs"
                      onClick={() => {
                        onSelectSkill(skill.id);
                        onNavigate('builder');
                      }}
                    >
                      <Code2 className="h-3 w-3" /> Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      title="Validate skill"
                      onClick={() => {
                        onSelectSkill(skill.id);
                        onNavigate('validator');
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      title="Duplicate skill"
                      onClick={() => onDuplicateSkill(skill.id)}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      title="Export ZIP package"
                      onClick={async () => {
                        await downloadSkillZip(skill);
                        onNotify(`Exported ${skill.directoryName}.zip`);
                      }}
                    >
                      <Download className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      title="Delete skill"
                      className="hover:text-danger"
                      onClick={() => onDeleteSkill(skill.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
