import { useMemo, useState } from 'react';
import { LayoutGrid, Eye, Plus, Download, Search } from 'lucide-react';
import { Card, Input } from '../components/ui/Primitives';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';
import { MarkdownPreview } from '../components/ui/MarkdownPreview';
import type { SkillProject, SkillTemplate } from '../types/skill';
import { SKILL_TEMPLATES } from '../data/templates';
import { parseSkillMd } from '../core/skillParser';
import { downloadSkillZip } from '../core/exporter';

export function TemplatesView({
  onUseTemplate,
  onNotify,
}: {
  onUseTemplate: (template: SkillTemplate) => void;
  onNotify: (msg: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [previewTemplate, setPreviewTemplate] = useState<SkillTemplate | null>(null);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(SKILL_TEMPLATES.map((t) => t.category)))],
    []
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SKILL_TEMPLATES.filter((t) => {
      if (category !== 'All' && t.category !== category) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [search, category]);

  const handleExportTemplateZip = async (tpl: SkillTemplate) => {
    const temp: SkillProject = {
      id: tpl.id,
      directoryName: tpl.directoryName,
      skillMd: tpl.skillMd,
      files: tpl.files,
      testScenarios: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await downloadSkillZip(temp);
    onNotify(`Exported ${tpl.directoryName}.zip`);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 animate-view">
      <div className="border-b border-border-subtle pb-4">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-semibold tracking-tight text-fg">Skill Templates</h1>
          <Badge variant="neutral">{SKILL_TEMPLATES.length} ready</Badge>
        </div>
        <p className="mt-1 text-xs text-fg-secondary">
          Spec-compliant starter skills with workflows, examples, constraints, and sample test scenarios.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-fg-muted" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search templates or tags…"
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-hover text-fg border border-border-strong'
                  : 'text-fg-muted hover:text-fg border border-transparent'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {filtered.map((tpl) => (
          <Card key={tpl.id} className="flex flex-col justify-between p-4 hover:border-border-strong transition-colors">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-md border border-border-subtle bg-canvas text-accent">
                    <LayoutGrid className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-fg">{tpl.title}</h3>
                    <span className="font-mono text-[10.5px] text-fg-muted">{tpl.directoryName}/</span>
                  </div>
                </div>
                <Badge variant="neutral">{tpl.category}</Badge>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-fg-secondary">{tpl.summary}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {tpl.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-fg-muted border border-border-subtle"
                  >
                    #{tag}
                  </span>
                ))}
                {tpl.files.length > 0 && (
                  <Badge variant="info">+{tpl.files.length} ref file</Badge>
                )}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
              <div className="flex items-center gap-1.5">
                <Button variant="ghost" size="xs" onClick={() => setPreviewTemplate(tpl)}>
                  <Eye className="h-3.5 w-3.5" /> Preview
                </Button>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => handleExportTemplateZip(tpl)}
                  title="Download starter ZIP"
                >
                  <Download className="h-3.5 w-3.5" /> ZIP
                </Button>
              </div>
              <Button variant="primary" size="xs" onClick={() => onUseTemplate(tpl)}>
                <Plus className="h-3.5 w-3.5" /> Use Template
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Preview Dialog */}
      <Dialog
        open={Boolean(previewTemplate)}
        onClose={() => setPreviewTemplate(null)}
        title={previewTemplate?.title || ''}
        description={previewTemplate ? `${previewTemplate.directoryName}/SKILL.md` : ''}
        maxWidth="max-w-2xl"
      >
        {previewTemplate && (
          <div className="space-y-4">
            <div className="rounded-lg border border-border-subtle bg-canvas p-4 max-h-[52vh] overflow-y-auto">
              <MarkdownPreview markdown={parseSkillMd(previewTemplate.skillMd).body} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => handleExportTemplateZip(previewTemplate)}>
                <Download className="h-3.5 w-3.5" /> Export ZIP
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  onUseTemplate(previewTemplate);
                  setPreviewTemplate(null);
                }}
              >
                <Plus className="h-3.5 w-3.5" /> Customize in Builder
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
