import { useMemo, useState, useEffect, useRef } from 'react';
import { Search, ArrowRight, FileCode2, LayoutGrid } from 'lucide-react';
import type { RouteId, SkillProject, SkillTemplate } from '../../types/skill';
import { NAV_ITEMS } from './Sidebar';

export function CommandSearch({
  open,
  onClose,
  skills,
  templates,
  onNavigate,
  onSelectSkill,
  onUseTemplate,
}: {
  open: boolean;
  onClose: () => void;
  skills: SkillProject[];
  templates: SkillTemplate[];
  onNavigate: (route: RouteId) => void;
  onSelectSkill: (id: string) => void;
  onUseTemplate: (template: SkillTemplate) => void;
}) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 10);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const q = query.trim().toLowerCase();

  const filteredNav = useMemo(
    () => NAV_ITEMS.filter((i) => !q || i.label.toLowerCase().includes(q)),
    [q]
  );
  const filteredSkills = useMemo(
    () =>
      skills.filter(
        (s) =>
          !q ||
          s.directoryName.toLowerCase().includes(q) ||
          s.skillMd.toLowerCase().includes(q)
      ),
    [q, skills]
  );
  const filteredTemplates = useMemo(
    () =>
      templates.filter(
        (t) =>
          !q ||
          t.title.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q))
      ),
    [q, templates]
  );

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4" role="dialog" aria-modal="true" aria-label="Quick search">
      <div className="absolute inset-0 bg-black/65 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-xl border border-border-strong bg-surface shadow-[var(--shadow-lg)] animate-view">
        <div className="flex items-center gap-2.5 border-b border-border-subtle px-4 py-3">
          <Search className="h-4 w-4 text-fg-muted shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a view, skill, or starter template…"
            className="w-full bg-transparent text-sm text-fg placeholder:text-fg-muted focus:outline-none"
          />
          <kbd className="rounded border border-border-subtle bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-fg-muted">
            ESC
          </kbd>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-3">
          {filteredNav.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-fg-muted">
                Navigation
              </div>
              {filteredNav.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-sm text-fg-secondary hover:bg-hover hover:text-fg transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-fg-muted" />
                      <span>{item.label}</span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-fg-muted" />
                  </button>
                );
              })}
            </div>
          )}

          {filteredSkills.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-fg-muted">
                My Skills ({filteredSkills.length})
              </div>
              {filteredSkills.slice(0, 6).map((skill) => (
                <button
                  key={skill.id}
                  type="button"
                  onClick={() => {
                    onSelectSkill(skill.id);
                    onNavigate('builder');
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-sm text-fg-secondary hover:bg-hover hover:text-fg transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <FileCode2 className="h-4 w-4 text-accent shrink-0" />
                    <span className="font-mono text-xs truncate">{skill.directoryName}</span>
                  </span>
                  <span className="text-[11px] text-fg-muted shrink-0">Open in Builder</span>
                </button>
              ))}
            </div>
          )}

          {filteredTemplates.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-fg-muted">
                Starter Templates
              </div>
              {filteredTemplates.slice(0, 5).map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    onUseTemplate(tpl);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-sm text-fg-secondary hover:bg-hover hover:text-fg transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <LayoutGrid className="h-4 w-4 text-fg-muted shrink-0" />
                    <span className="truncate">{tpl.title}</span>
                  </span>
                  <span className="text-[11px] text-fg-muted shrink-0">{tpl.category}</span>
                </button>
              ))}
            </div>
          )}

          {filteredNav.length === 0 && filteredSkills.length === 0 && filteredTemplates.length === 0 && (
            <div className="py-10 text-center text-xs text-fg-muted">
              No matching views, skills, or templates found for "{query}".
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
