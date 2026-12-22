import { Sun, Moon, Trash2, Download, ShieldCheck } from 'lucide-react';
import { Card, Input } from '../components/ui/Primitives';
import { Button } from '../components/ui/Button';
import type { AppSettings, SkillProject } from '../types/skill';
import { downloadMetadataJson } from '../core/exporter';
import { GITHUB_REPO_URL } from '../components/layout/Sidebar';
import { GithubIcon } from '../components/layout/Topbar';

export function SettingsView({
  settings,
  activeSkill,
  skillCount,
  onUpdateSettings,
  onResetWorkspace,
  onNotify,
}: {
  settings: AppSettings;
  activeSkill: SkillProject | null;
  skillCount: number;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetWorkspace: () => void;
  onNotify: (msg: string) => void;
}) {
  return (
    <div className="mx-auto max-w-3xl space-y-5 animate-view">
      <div className="border-b border-border-subtle pb-4">
        <h1 className="text-xl font-semibold tracking-tight text-fg">Settings</h1>
        <p className="mt-1 text-xs text-fg-secondary">
          Preferences are saved locally in IndexedDB. No account or cloud sync is required.
        </p>
      </div>

      {/* Appearance */}
      <Card className="p-5 space-y-4">
        <h2 className="text-sm font-semibold text-fg">Appearance</h2>
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-fg">Color Theme</div>
            <p className="text-[11px] text-fg-muted">
              Switch between obsidian dark mode (default) and crisp light mode.
            </p>
          </div>
          <div className="flex rounded-md border border-border-subtle bg-canvas p-0.5">
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'dark' })}
              className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                settings.theme === 'dark' ? 'bg-hover text-fg' : 'text-fg-muted hover:text-fg'
              }`}
            >
              <Moon className="h-3.5 w-3.5" /> Dark
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'light' })}
              className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                settings.theme === 'light' ? 'bg-hover text-fg' : 'text-fg-muted hover:text-fg'
              }`}
            >
              <Sun className="h-3.5 w-3.5" /> Light
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-border-subtle pt-4">
          <div>
            <div className="text-xs font-medium text-fg">Show GitHub star invitation</div>
            <p className="text-[11px] text-fg-muted">
              Displays the small optional support note at the bottom of the sidebar.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.showStarBanner}
            onChange={(e) => onUpdateSettings({ showStarBanner: e.target.checked })}
            aria-label="Show GitHub star invitation"
            className="h-4 w-4 accent-[var(--accent)] cursor-pointer"
          />
        </div>
      </Card>

      {/* Author Defaults */}
      <Card className="p-5 space-y-4">
        <h2 className="text-sm font-semibold text-fg">Authoring Defaults</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-fg-secondary">
              Default license
            </label>
            <Input
              value={settings.defaultLicense}
              onChange={(e) => onUpdateSettings({ defaultLicense: e.target.value })}
              placeholder="MIT"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg-secondary">
              Default author metadata
            </label>
            <Input
              value={settings.defaultAuthor}
              onChange={(e) => onUpdateSettings({ defaultAuthor: e.target.value })}
              placeholder="your-github-handle"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-fg-secondary">
            Auto-save debounce (ms)
          </label>
          <Input
            type="number"
            min={200}
            max={5000}
            step={100}
            value={settings.autoSaveDelayMs}
            onChange={(e) =>
              onUpdateSettings({ autoSaveDelayMs: Math.max(200, Number(e.target.value) || 600) })
            }
            className="max-w-[180px] font-mono"
          />
        </div>
      </Card>

      {/* Export & Data */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-success" />
          <h2 className="text-sm font-semibold text-fg">Local Data & Exports</h2>
        </div>
        <p className="text-xs text-fg-secondary">
          Currently storing <strong>{skillCount}</strong> skill(s) in your browser's IndexedDB. No API keys or credentials are ever stored in localStorage.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={!activeSkill}
            onClick={() => {
              if (!activeSkill) return;
              downloadMetadataJson(activeSkill);
              onNotify(`Exported ${activeSkill.directoryName}-metadata.json`);
            }}
          >
            <Download className="h-3.5 w-3.5" /> Export Active Metadata JSON
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              if (
                window.confirm(
                  'Clear all local skills and activity history from IndexedDB? Export any important skills first.'
                )
              ) {
                onResetWorkspace();
              }
            }}
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear Local Workspace
          </Button>
        </div>
      </Card>

      {/* About */}
      <Card className="p-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-sm font-semibold text-fg">AgentSkill Studio v1.0.0</div>
          <p className="text-xs text-fg-muted">
            MIT Licensed · Open-source workspace for portable AI Agent Skills.
          </p>
        </div>
        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-elevated px-3 py-1.5 text-xs font-medium text-fg hover:bg-hover transition-colors self-start"
        >
          <GithubIcon className="h-3.5 w-3.5" /> View Repository
        </a>
      </Card>
    </div>
  );
}
