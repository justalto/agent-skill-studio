import {
  LayoutDashboard,
  FolderKanban,
  Code2,
  ShieldCheck,
  CheckCircle2,
  Gauge,
  FlaskConical,
  LayoutGrid,
  BookOpen,
  Settings,
  Star,
  X,
} from 'lucide-react';
import type { RouteId } from '../../types/skill';
import { cn } from '../../lib/utils';

export const GITHUB_REPO_URL = 'https://github.com/justalto/agent-skill-studio';

export const NAV_ITEMS: Array<{
  id: RouteId;
  label: string;
  icon: typeof LayoutDashboard;
  group: 'workspace' | 'analyze' | 'resources';
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'workspace' },
  { id: 'skills', label: 'My Skills', icon: FolderKanban, group: 'workspace' },
  { id: 'builder', label: 'Skill Builder', icon: Code2, group: 'workspace' },
  { id: 'validator', label: 'Validator', icon: CheckCircle2, group: 'analyze' },
  { id: 'security', label: 'Security Scanner', icon: ShieldCheck, group: 'analyze' },
  { id: 'tokens', label: 'Token Analyzer', icon: Gauge, group: 'analyze' },
  { id: 'tests', label: 'Test Scenarios', icon: FlaskConical, group: 'analyze' },
  { id: 'templates', label: 'Templates', icon: LayoutGrid, group: 'resources' },
  { id: 'docs', label: 'Documentation', icon: BookOpen, group: 'resources' },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'resources' },
];

export function Sidebar({
  activeRoute,
  onNavigate,
  errorCount,
  securityCount,
  skillCount,
  showStarBanner,
  onDismissStarBanner,
  mobileOpen,
  onCloseMobile,
}: {
  activeRoute: RouteId;
  onNavigate: (route: RouteId) => void;
  errorCount: number;
  securityCount: number;
  skillCount: number;
  showStarBanner: boolean;
  onDismissStarBanner: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const groups: Array<{ key: 'workspace' | 'analyze' | 'resources'; title: string }> = [
    { key: 'workspace', title: 'Workspace' },
    { key: 'analyze', title: 'Analysis & Testing' },
    { key: 'resources', title: 'Resources' },
  ];

  const handleNav = (id: RouteId) => {
    onNavigate(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-surface">
      <div className="flex-1 overflow-y-auto px-3 py-3">
        {groups.map((group) => (
          <div key={group.key} className="mb-5 last:mb-0">
            <div className="mb-1.5 px-2.5 text-[10.5px] font-semibold uppercase tracking-wider text-fg-muted">
              {group.title}
            </div>
            <nav aria-label={group.title} className="space-y-0.5">
              {NAV_ITEMS.filter((i) => i.group === group.key).map((item) => {
                const Icon = item.icon;
                const active = activeRoute === item.id;
                let pill: { label: number; tone: string } | null = null;
                if (item.id === 'skills' && skillCount > 0) {
                  pill = { label: skillCount, tone: 'text-fg-muted bg-hover' };
                } else if (item.id === 'validator' && errorCount > 0) {
                  pill = { label: errorCount, tone: 'text-danger bg-danger-subtle' };
                } else if (item.id === 'security' && securityCount > 0) {
                  pill = { label: securityCount, tone: 'text-warning bg-warning-subtle' };
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex w-full items-center justify-between rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors cursor-pointer',
                      active
                        ? 'bg-hover text-fg'
                        : 'text-fg-secondary hover:bg-hover/70 hover:text-fg'
                    )}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-accent' : 'text-fg-muted')} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {pill && (
                      <span
                        className={cn(
                          'ml-2 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none',
                          pill.tone
                        )}
                      >
                        {pill.label}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        ))}
      </div>

      {showStarBanner && (
        <div className="border-t border-border-subtle p-3">
          <div className="relative rounded-lg border border-border-subtle bg-elevated p-3">
            <button
              type="button"
              onClick={onDismissStarBanner}
              aria-label="Dismiss GitHub star note"
              className="absolute right-2 top-2 rounded p-0.5 text-fg-muted hover:text-fg cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
            <div className="flex items-center gap-1.5 text-xs font-medium text-fg">
              <Star className="h-3.5 w-3.5 text-warning" />
              <span>Open source & local-first</span>
            </div>
            <p className="mt-1 pr-3 text-[11px] leading-relaxed text-fg-muted">
              If AgentSkill Studio helps your workflow, consider giving the project a star on GitHub.
            </p>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
            >
              Star on GitHub →
            </a>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:flex w-60 shrink-0 flex-col border-r border-border-subtle">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-64 max-w-[82vw] flex-col border-r border-border-strong bg-surface shadow-[var(--shadow-lg)]">
            <div className="flex h-14 items-center justify-between border-b border-border-subtle px-4">
              <span className="text-sm font-semibold text-fg">Navigation</span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="rounded-md p-1 text-fg-muted hover:bg-hover hover:text-fg cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">{navContent}</div>
          </aside>
        </div>
      )}
    </>
  );
}
