import { useMemo, useState } from 'react';
import {
  Undo2,
  Redo2,
  Copy,
  Download,
  FileArchive,
  Plus,
  Trash2,
  FileCode2,
  FolderOpen,
  SlidersHorizontal,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Eye,
  Code2,
  Check,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input, Textarea, EmptyState } from '../components/ui/Primitives';
import { CodeEditor } from '../components/ui/CodeEditor';
import { MarkdownPreview } from '../components/ui/MarkdownPreview';
import { Dialog } from '../components/ui/Dialog';
import type { RouteId, SkillFile, SkillProject } from '../types/skill';
import {
  categorizeSkillPath,
  getUtf8ByteLength,
  normalizeRelativePath,
  parseSkillMd,
  updateSkillFrontmatter,
} from '../core/skillParser';
import { validateSkill } from '../core/validator';
import { downloadSkillMarkdown, downloadSkillZip } from '../core/exporter';

export function SkillBuilderView({
  skill,
  onUpdateSkillMd,
  onUpdateDirectoryName,
  onAddFile,
  onUpdateFile,
  onDeleteFile,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  saveStatus,
  jumpTarget,
  onClearJumpTarget,
  onNavigate,
  onNewSkill,
  onNotify,
}: {
  skill: SkillProject | null;
  onUpdateSkillMd: (next: string) => void;
  onUpdateDirectoryName: (name: string) => void;
  onAddFile: (file: SkillFile) => void;
  onUpdateFile: (path: string, content: string) => void;
  onDeleteFile: (path: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  saveStatus: 'saved' | 'saving';
  jumpTarget: { filePath?: string; line?: number } | null;
  onClearJumpTarget: () => void;
  onNavigate: (route: RouteId) => void;
  onNewSkill: () => void;
  onNotify: (msg: string) => void;
}) {
  const [activeFilePath, setActiveFilePath] = useState<string>('SKILL.md');
  const [showInspector, setShowInspector] = useState(true);
  const [paneMode, setPaneMode] = useState<'split' | 'editor' | 'preview'>('split');
  const [inspectorTab, setInspectorTab] = useState<'metadata' | 'files'>('metadata');
  const [copied, setCopied] = useState(false);

  // Add file dialog state
  const [addFileOpen, setAddFileOpen] = useState(false);
  const [newFilePath, setNewFilePath] = useState('references/GUIDE.md');
  const [newFileContent, setNewFileContent] = useState('# Reference Guide\n\nAdd detailed supporting notes here.\n');

  // Metadata kv add state
  const [newMetaKey, setNewMetaKey] = useState('');
  const [newMetaVal, setNewMetaVal] = useState('');

  const parsed = useMemo(() => (skill ? parseSkillMd(skill.skillMd) : null), [skill]);
  const validation = useMemo(() => (skill ? validateSkill(skill) : null), [skill]);

  // If jump target changes active file
  const effectiveFilePath =
    jumpTarget?.filePath && (jumpTarget.filePath === 'SKILL.md' || skill?.files.some((f) => f.path === jumpTarget.filePath))
      ? jumpTarget.filePath
      : skill?.files.some((f) => f.path === activeFilePath) || activeFilePath === 'SKILL.md'
        ? activeFilePath
        : 'SKILL.md';

  if (!skill || !parsed || !validation) {
    return (
      <div className="mx-auto max-w-3xl py-10">
        <EmptyState
          icon={<Code2 className="h-5 w-5" />}
          title="No active skill selected"
          description="Create a new skill or select one from My Skills to open the split-screen editor."
          action={
            <Button variant="primary" size="sm" onClick={onNewSkill}>
              <Plus className="h-3.5 w-3.5" /> Create New Skill
            </Button>
          }
        />
      </div>
    );
  }

  const fm = parsed.frontmatter;
  const currentFile =
    effectiveFilePath === 'SKILL.md'
      ? null
      : skill.files.find((f) => f.path === effectiveFilePath) ?? null;

  const editorValue = currentFile ? currentFile.content : skill.skillMd;
  const previewMarkdown = currentFile
    ? effectiveFilePath.endsWith('.md')
      ? currentFile.content
      : `\`\`\`${effectiveFilePath.split('.').pop() || 'text'}\n${currentFile.content}\n\`\`\``
    : parsed.body;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(editorValue);
    setCopied(true);
    onNotify(`Copied ${effectiveFilePath} to clipboard`);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleFrontmatterChange = (patch: Record<string, unknown>) => {
    onUpdateSkillMd(updateSkillFrontmatter(skill.skillMd, patch));
    if (typeof patch.name === 'string' && patch.name.trim()) {
      onUpdateDirectoryName(patch.name.trim());
    }
  };

  const handleAddMetaPair = () => {
    if (!newMetaKey.trim()) return;
    const existingMeta =
      fm?.metadata && typeof fm.metadata === 'object' && !Array.isArray(fm.metadata)
        ? { ...fm.metadata }
        : {};
    existingMeta[newMetaKey.trim()] = newMetaVal.trim();
    handleFrontmatterChange({ metadata: existingMeta });
    setNewMetaKey('');
    setNewMetaVal('');
  };

  const handleRemoveMetaPair = (key: string) => {
    if (!fm?.metadata || typeof fm.metadata !== 'object') return;
    const copy = { ...fm.metadata };
    delete copy[key];
    handleFrontmatterChange({ metadata: Object.keys(copy).length > 0 ? copy : undefined });
  };

  const handleCreateFile = () => {
    const clean = normalizeRelativePath(newFilePath);
    if (!clean || clean === 'SKILL.md' || clean.includes('..')) {
      onNotify('Enter a valid relative file path (e.g. references/API.md or scripts/check.py).');
      return;
    }
    if (skill.files.some((f) => f.path === clean)) {
      onNotify(`"${clean}" already exists.`);
      return;
    }
    onAddFile({
      path: clean,
      content: newFileContent,
      category: categorizeSkillPath(clean),
      isBinary: false,
      sizeBytes: getUtf8ByteLength(newFileContent),
    });
    setActiveFilePath(clean);
    setAddFileOpen(false);
    setNewFilePath('references/NEW_FILE.md');
    setNewFileContent('# Supporting Reference\n\n');
  };

  const insertSnippet = (label: string, snippet: string) => {
    onUpdateSkillMd(`${skill.skillMd.trimEnd()}\n\n${snippet}\n`);
    setActiveFilePath('SKILL.md');
    onNotify(`Inserted ${label}`);
  };

  return (
    <div className="flex h-[calc(100vh-5.5rem)] min-h-[540px] flex-col gap-3 animate-view">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-elevated px-3 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowInspector((v) => !v)}
            title={showInspector ? 'Hide metadata & files panel' : 'Show metadata & files panel'}
            aria-label="Toggle metadata and files panel"
          >
            {showInspector ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
          </Button>
          <span className="truncate font-mono text-xs font-semibold text-fg">
            {skill.directoryName}/{effectiveFilePath}
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-fg-muted">
            {saveStatus === 'saving' ? 'Saving…' : 'Saved'}
          </span>
          <button
            type="button"
            onClick={() => onNavigate('validator')}
            className="hidden md:inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-canvas px-2 py-0.5 text-[11px] hover:border-border-strong transition-colors cursor-pointer"
          >
            {validation.errorCount === 0 ? (
              <>
                <CheckCircle2 className="h-3 w-3 text-success" />
                <span className="text-success font-medium">Valid</span>
              </>
            ) : (
              <>
                <XCircle className="h-3 w-3 text-danger" />
                <span className="text-danger font-medium">{validation.errorCount} error(s)</span>
              </>
            )}
            {validation.warningCount > 0 && (
              <>
                <span className="text-fg-muted">·</span>
                <AlertTriangle className="h-3 w-3 text-warning" />
                <span className="text-warning">{validation.warningCount}</span>
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Split/Editor/Preview toggle */}
          <div className="hidden sm:flex rounded-md border border-border-subtle bg-canvas p-0.5">
            {([
              { id: 'editor', label: 'Code', icon: Code2 },
              { id: 'split', label: 'Split', icon: SlidersHorizontal },
              { id: 'preview', label: 'Preview', icon: Eye },
            ] as const).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPaneMode(m.id)}
                className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  paneMode === m.id ? 'bg-hover text-fg' : 'text-fg-muted hover:text-fg'
                }`}
              >
                <m.icon className="h-3 w-3" />
                {m.label}
              </button>
            ))}
          </div>

          <Button variant="ghost" size="icon" onClick={onUndo} disabled={!canUndo} title="Undo" aria-label="Undo">
            <Undo2 className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={onRedo} disabled={!canRedo} title="Redo" aria-label="Redo">
            <Redo2 className="h-3.5 w-3.5" />
          </Button>
          <Button variant="secondary" size="xs" onClick={handleCopy}>
            {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
            <span className="hidden md:inline">{copied ? 'Copied' : 'Copy'}</span>
          </Button>
          <Button
            variant="secondary"
            size="xs"
            onClick={() => {
              downloadSkillMarkdown(skill);
              onNotify(`Downloaded ${skill.directoryName}-SKILL.md`);
            }}
          >
            <Download className="h-3 w-3" />
            <span className="hidden lg:inline">SKILL.md</span>
          </Button>
          <Button
            variant="primary"
            size="xs"
            onClick={async () => {
              await downloadSkillZip(skill);
              onNotify(`Exported ${skill.directoryName}.zip`);
            }}
          >
            <FileArchive className="h-3 w-3" />
            <span>Export ZIP</span>
          </Button>
        </div>
      </div>

      {/* Main Editor Body */}
      <div className="flex flex-1 gap-3 min-h-0 overflow-hidden">
        {/* Left Inspector Drawer (Visual Form + Package Files) */}
        {showInspector && (
          <aside className="hidden lg:flex w-72 shrink-0 flex-col rounded-lg border border-border-subtle bg-surface overflow-hidden">
            <div className="flex border-b border-border-subtle p-1">
              <button
                type="button"
                onClick={() => setInspectorTab('metadata')}
                className={`flex-1 rounded py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  inspectorTab === 'metadata' ? 'bg-hover text-fg' : 'text-fg-muted hover:text-fg'
                }`}
              >
                Metadata
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('files')}
                className={`flex-1 rounded py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  inspectorTab === 'files' ? 'bg-hover text-fg' : 'text-fg-muted hover:text-fg'
                }`}
              >
                Files ({skill.files.length + 1})
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-3.5">
              {inspectorTab === 'metadata' ? (
                <>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-fg-secondary">
                      Skill name <span className="text-danger">*</span>
                    </label>
                    <Input
                      value={fm?.name ?? ''}
                      onChange={(e) => handleFrontmatterChange({ name: e.target.value })}
                      placeholder="my-skill-name"
                      className="h-8 font-mono text-xs"
                    />
                    <p className="mt-1 text-[10px] text-fg-muted">
                      Lowercase letters, digits & hyphens (max 64). Matches folder name.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 flex items-center justify-between text-[11px] font-medium text-fg-secondary">
                      <span>
                        Description <span className="text-danger">*</span>
                      </span>
                      <span className="font-mono text-[10px] text-fg-muted">
                        {(fm?.description ?? '').length}/1024
                      </span>
                    </label>
                    <Textarea
                      rows={4}
                      value={fm?.description ?? ''}
                      onChange={(e) => handleFrontmatterChange({ description: e.target.value })}
                      placeholder="Describe what this skill does and when agents should use it..."
                      className="text-xs"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-fg-secondary">
                      License
                    </label>
                    <Input
                      value={fm?.license ?? ''}
                      onChange={(e) => handleFrontmatterChange({ license: e.target.value })}
                      placeholder="MIT"
                      className="h-8 text-xs"
                    />
                  </div>

                  <div>
                    <label className="mb-1 flex items-center justify-between text-[11px] font-medium text-fg-secondary">
                      <span>Compatibility</span>
                      <span className="font-mono text-[10px] text-fg-muted">
                        {(fm?.compatibility ?? '').length}/500
                      </span>
                    </label>
                    <Textarea
                      rows={2}
                      value={fm?.compatibility ?? ''}
                      onChange={(e) => handleFrontmatterChange({ compatibility: e.target.value })}
                      placeholder="e.g. Requires git and Node.js 20+"
                      className="text-xs"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-fg-secondary">
                      Allowed tools <span className="text-fg-muted font-normal">(experimental)</span>
                    </label>
                    <Input
                      value={typeof fm?.['allowed-tools'] === 'string' ? fm['allowed-tools'] : ''}
                      onChange={(e) => handleFrontmatterChange({ 'allowed-tools': e.target.value })}
                      placeholder="Bash(git:*) Read"
                      className="h-8 font-mono text-xs"
                    />
                  </div>

                  {/* Metadata KV map */}
                  <div className="border-t border-border-subtle pt-3">
                    <div className="mb-2 text-[11px] font-medium text-fg-secondary">
                      Custom metadata
                    </div>
                    {fm?.metadata && typeof fm.metadata === 'object' && !Array.isArray(fm.metadata) && (
                      <div className="mb-2 space-y-1">
                        {Object.entries(fm.metadata).map(([k, v]) => (
                          <div
                            key={k}
                            className="flex items-center justify-between gap-1 rounded border border-border-subtle bg-canvas px-2 py-1 text-[11px]"
                          >
                            <span className="truncate font-mono text-fg">
                              <span className="text-accent">{k}</span>: {String(v)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveMetaPair(k)}
                              aria-label={`Remove metadata key ${k}`}
                              className="text-fg-muted hover:text-danger cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-1.5">
                      <Input
                        value={newMetaKey}
                        onChange={(e) => setNewMetaKey(e.target.value)}
                        placeholder="key"
                        className="h-7 text-xs font-mono"
                      />
                      <Input
                        value={newMetaVal}
                        onChange={(e) => setNewMetaVal(e.target.value)}
                        placeholder="value"
                        className="h-7 text-xs"
                      />
                    </div>
                    <Button
                      variant="secondary"
                      size="xs"
                      className="mt-1.5 w-full"
                      onClick={handleAddMetaPair}
                      disabled={!newMetaKey.trim()}
                    >
                      <Plus className="h-3 w-3" /> Add metadata
                    </Button>
                  </div>

                  {/* Quick section snippets */}
                  <div className="border-t border-border-subtle pt-3">
                    <div className="mb-2 text-[11px] font-medium text-fg-secondary">
                      Insert section
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        variant="ghost"
                        size="xs"
                        className="border border-border-subtle"
                        onClick={() =>
                          insertSnippet(
                            'Examples section',
                            '## Examples\n\n**Input:** Describe a realistic user request.\n\n```markdown\nExpected structured output\n```'
                          )
                        }
                      >
                        + Example
                      </Button>
                      <Button
                        variant="ghost"
                        size="xs"
                        className="border border-border-subtle"
                        onClick={() =>
                          insertSnippet(
                            'Edge Cases section',
                            '## Edge Cases & Constraints\n\n- State assumptions explicitly.\n- Never fabricate tool outputs.'
                          )
                        }
                      >
                        + Edge Cases
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-fg-muted">
                      <FolderOpen className="h-3.5 w-3.5" />
                      {skill.directoryName}/
                    </span>
                    <Button variant="secondary" size="xs" onClick={() => setAddFileOpen(true)}>
                      <Plus className="h-3 w-3" /> Add
                    </Button>
                  </div>

                  <div className="space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveFilePath('SKILL.md');
                        onClearJumpTarget();
                      }}
                      className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 font-mono text-xs transition-colors cursor-pointer ${
                        effectiveFilePath === 'SKILL.md'
                          ? 'bg-hover text-accent font-medium'
                          : 'text-fg-secondary hover:bg-hover/60 hover:text-fg'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <FileCode2 className="h-3.5 w-3.5 shrink-0" />
                        SKILL.md
                      </span>
                      <Badge variant="neutral">root</Badge>
                    </button>

                    {skill.files.map((file) => (
                      <div
                        key={file.path}
                        className={`group flex items-center justify-between rounded-md px-2.5 py-1.5 font-mono text-xs transition-colors ${
                          effectiveFilePath === file.path
                            ? 'bg-hover text-accent font-medium'
                            : 'text-fg-secondary hover:bg-hover/60 hover:text-fg'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActiveFilePath(file.path);
                            onClearJumpTarget();
                          }}
                          className="flex flex-1 items-center gap-2 truncate text-left cursor-pointer"
                        >
                          <FileCode2 className="h-3.5 w-3.5 shrink-0 text-fg-muted" />
                          <span className="truncate">{file.path}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (effectiveFilePath === file.path) setActiveFilePath('SKILL.md');
                            onDeleteFile(file.path);
                          }}
                          title={`Delete ${file.path}`}
                          aria-label={`Delete ${file.path}`}
                          className="ml-1 opacity-0 group-hover:opacity-100 text-fg-muted hover:text-danger cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <p className="rounded-md border border-border-subtle bg-canvas p-2.5 text-[11px] leading-relaxed text-fg-muted">
                    Use <code className="font-mono text-fg-secondary">references/</code> for docs,{' '}
                    <code className="font-mono text-fg-secondary">scripts/</code> for helper code,
                    and <code className="font-mono text-fg-secondary">assets/</code> for templates.
                    Keep links one level deep from SKILL.md.
                  </p>
                </>
              )}
            </div>
          </aside>
        )}

        {/* Split-screen Editor & Preview */}
        <div
          className={`flex-1 grid min-w-0 gap-3 overflow-hidden ${
            paneMode === 'split' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {paneMode !== 'preview' && (
            <div className="flex flex-col overflow-hidden rounded-lg border border-border-subtle bg-canvas min-h-[260px]">
              <div className="flex h-9 shrink-0 items-center justify-between border-b border-border-subtle bg-surface px-3">
                <span className="font-mono text-[11px] text-fg-secondary">
                  {effectiveFilePath === 'SKILL.md' ? 'YAML + Markdown Editor' : effectiveFilePath}
                </span>
                {currentFile?.isBinary && <Badge variant="warning">binary preserved</Badge>}
              </div>
              <div className="flex-1 min-h-0 overflow-hidden">
                <CodeEditor
                  value={editorValue}
                  onChange={(next) => {
                    onClearJumpTarget();
                    if (currentFile) {
                      onUpdateFile(currentFile.path, next);
                    } else {
                      onUpdateSkillMd(next);
                    }
                  }}
                  highlightLine={jumpTarget?.line ?? null}
                  readOnly={Boolean(currentFile?.isBinary)}
                  ariaLabel={`Edit ${effectiveFilePath}`}
                />
              </div>
            </div>
          )}

          {paneMode !== 'editor' && (
            <div className="flex flex-col overflow-hidden rounded-lg border border-border-subtle bg-elevated min-h-[260px]">
              <div className="flex h-9 shrink-0 items-center justify-between border-b border-border-subtle bg-surface px-3">
                <span className="text-[11px] font-medium text-fg-secondary">
                  Live Preview (Sanitized)
                </span>
                <span className="text-[10px] text-fg-muted">scripts never executed</span>
              </div>
              <div className="flex-1 overflow-y-auto p-5">
                {effectiveFilePath === 'SKILL.md' && fm && (
                  <div className="mb-5 rounded-lg border border-border-subtle bg-canvas p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-sm font-semibold text-fg">
                        {fm.name || 'untitled-skill'}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {fm.license && <Badge variant="neutral">{fm.license}</Badge>}
                        {typeof fm.metadata?.version === 'string' && (
                          <Badge variant="info">v{fm.metadata.version}</Badge>
                        )}
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-fg-secondary">
                      {fm.description || 'Add a description to help agents discover this skill.'}
                    </p>
                    {fm.compatibility && (
                      <p className="mt-2 border-t border-border-subtle pt-2 text-[11px] text-fg-muted">
                        <strong className="text-fg-secondary">Compatibility:</strong> {fm.compatibility}
                      </p>
                    )}
                  </div>
                )}

                <MarkdownPreview markdown={previewMarkdown} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add supporting file dialog */}
      <Dialog
        open={addFileOpen}
        onClose={() => setAddFileOpen(false)}
        title="Add Supporting File"
        description="Add a file under references/, scripts/, or assets/ inside this skill package."
        maxWidth="max-w-lg"
      >
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-fg-secondary">
              Relative path
            </label>
            <Input
              value={newFilePath}
              onChange={(e) => setNewFilePath(e.target.value)}
              placeholder="references/CHECKLIST.md"
              className="font-mono text-xs"
            />
            <div className="mt-1.5 flex flex-wrap gap-1">
              {['references/GUIDE.md', 'scripts/validate.py', 'assets/template.txt'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setNewFilePath(preset)}
                  className="rounded border border-border-subtle bg-canvas px-2 py-0.5 font-mono text-[10px] text-fg-muted hover:text-fg cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg-secondary">
              Initial content
            </label>
            <Textarea
              rows={7}
              value={newFileContent}
              onChange={(e) => setNewFileContent(e.target.value)}
              className="font-mono text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setAddFileOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleCreateFile}>
              Create File
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
