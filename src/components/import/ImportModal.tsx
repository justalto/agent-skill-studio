import React, { useRef, useState } from 'react';
import {
  Upload,
  FolderOpen,
  FileArchive,
  FileText,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ClipboardPaste,
} from 'lucide-react';
import { Dialog } from '../ui/Dialog';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Input, Textarea } from '../ui/Primitives';
import {
  parseFolderFileList,
  parsePastedMarkdown,
  parseSingleMarkdownFile,
  parseZipSkillArchive,
} from '../../core/importer';
import { buildDirectoryTree, type DirectoryTreeNode } from '../../core/skillParser';
import type { ImportParseResult } from '../../types/skill';

function TreePreview({ node, depth = 0 }: { node: DirectoryTreeNode; depth?: number }) {
  return (
    <div>
      <div
        className="flex items-center gap-1.5 py-0.5 font-mono text-xs text-fg-secondary"
        style={{ paddingLeft: `${depth * 14}px` }}
      >
        <span className="text-fg-muted">{node.type === 'folder' ? '▸' : '·'}</span>
        <span className={node.name === 'SKILL.md' ? 'text-accent font-medium' : ''}>
          {node.name}
          {node.type === 'folder' ? '/' : ''}
        </span>
      </div>
      {node.children.map((child) => (
        <TreePreview key={child.path || child.name} node={child} depth={depth + 1} />
      ))}
    </div>
  );
}

export function ImportModal({
  open,
  onClose,
  onImport,
}: {
  open: boolean;
  onClose: () => void;
  onImport: (result: ImportParseResult) => void;
}) {
  const [tab, setTab] = useState<'file' | 'paste'>('file');
  const [pasteText, setPasteText] = useState('');
  const [pasteName, setPasteName] = useState('');
  const [preview, setPreview] = useState<ImportParseResult | null>(null);
  const [busy, setBusy] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setPreview(null);
    setPasteText('');
    setPasteName('');
    setBusy(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleFile = async (file: File) => {
    setBusy(true);
    try {
      const result = file.name.toLowerCase().endsWith('.zip')
        ? await parseZipSkillArchive(file)
        : await parseSingleMarkdownFile(file);
      setPreview(result);
    } finally {
      setBusy(false);
    }
  };

  const handleFolder = async (list: FileList) => {
    setBusy(true);
    try {
      const result = await parseFolderFileList(list);
      setPreview(result);
    } finally {
      setBusy(false);
    }
  };

  const handlePasteInspect = () => {
    setPreview(parsePastedMarkdown(pasteText, pasteName));
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) handleFile(f);
  };

  const tree = preview
    ? buildDirectoryTree(preview.directoryName, [
        ...(preview.skillMd
          ? [{ path: 'SKILL.md', content: preview.skillMd, category: 'root' as const, sizeBytes: preview.skillMd.length }]
          : []),
        ...preview.files,
      ])
    : null;

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Import Agent Skill"
      description="All parsing runs locally in your browser. Files are never uploaded and imported scripts are never executed."
      maxWidth="max-w-2xl"
    >
      <div className="mb-4 flex gap-1 rounded-md border border-border-subtle bg-canvas p-1">
        <button
          type="button"
          onClick={() => {
            setTab('file');
            setPreview(null);
          }}
          className={`flex-1 flex items-center justify-center gap-2 rounded py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            tab === 'file' ? 'bg-elevated text-fg shadow-[var(--shadow-sm)]' : 'text-fg-muted hover:text-fg'
          }`}
        >
          <Upload className="h-3.5 w-3.5" />
          Upload File / ZIP / Folder
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('paste');
            setPreview(null);
          }}
          className={`flex-1 flex items-center justify-center gap-2 rounded py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            tab === 'paste' ? 'bg-elevated text-fg shadow-[var(--shadow-sm)]' : 'text-fg-muted hover:text-fg'
          }`}
        >
          <ClipboardPaste className="h-3.5 w-3.5" />
          Paste Markdown
        </button>
      </div>

      {tab === 'file' ? (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="rounded-lg border border-dashed border-border-strong bg-canvas/70 px-6 py-8 text-center"
        >
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-border-subtle bg-elevated text-accent">
            <FileArchive className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-fg">Drop a SKILL.md or .zip package here</p>
          <p className="mt-1 text-xs text-fg-muted">
            Supports standalone Markdown files, zipped skill directories, and local folder selection.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button
              variant="primary"
              size="sm"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
            >
              <FileText className="h-3.5 w-3.5" />
              Choose SKILL.md or ZIP
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={busy}
              onClick={() => folderInputRef.current?.click()}
            >
              <FolderOpen className="h-3.5 w-3.5" />
              Choose Folder
            </Button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".md,.markdown,.txt,.zip"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = '';
            }}
          />
          <input
            ref={folderInputRef}
            type="file"
            multiple
            webkitdirectory=""
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) handleFolder(e.target.files);
              e.target.value = '';
            }}
          />
        </div>
      ) : (
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-fg-secondary">
              Directory name (optional — inferred from frontmatter if present)
            </label>
            <Input
              value={pasteName}
              onChange={(e) => setPasteName(e.target.value)}
              placeholder="e.g. pr-summary-helper"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg-secondary">
              SKILL.md content
            </label>
            <Textarea
              rows={9}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={'---\nname: my-skill\ndescription: ...\n---\n\n# Instructions'}
              className="font-mono text-xs"
            />
          </div>
          <div className="flex justify-end">
            <Button variant="secondary" size="sm" onClick={handlePasteInspect} disabled={!pasteText.trim()}>
              Inspect Structure
            </Button>
          </div>
        </div>
      )}

      {busy && (
        <p className="mt-4 text-center text-xs text-fg-muted">Parsing files locally…</p>
      )}

      {preview && (
        <div className="mt-5 space-y-3 rounded-lg border border-border-subtle bg-elevated p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-fg">
                {preview.directoryName}/
              </span>
              <Badge variant={preview.errors.length === 0 ? 'success' : 'danger'}>
                {preview.errors.length === 0 ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" /> Ready to import
                  </>
                ) : (
                  <>
                    <XCircle className="h-3 w-3" /> {preview.errors.length} issue(s)
                  </>
                )}
              </Badge>
            </div>
            <span className="text-[11px] text-fg-muted">
              {preview.discoveredPaths.length} file(s) discovered
            </span>
          </div>

          {tree && (
            <div className="max-h-36 overflow-y-auto rounded border border-border-subtle bg-canvas p-2.5">
              <TreePreview node={tree} />
            </div>
          )}

          {preview.errors.length > 0 && (
            <div className="space-y-1 rounded border border-danger/25 bg-danger-subtle p-2.5 text-xs text-danger">
              {preview.errors.map((err, i) => (
                <div key={i} className="flex items-start gap-2">
                  <XCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>{err}</span>
                </div>
              ))}
            </div>
          )}

          {preview.warnings.length > 0 && (
            <div className="space-y-1 rounded border border-warning/25 bg-warning-subtle p-2.5 text-xs text-warning">
              {preview.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-2">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!preview.skillMd && preview.files.length === 0}
              onClick={() => {
                onImport(preview);
                handleClose();
              }}
            >
              Import into Workspace
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
