import {
  Search,
  Sun,
  Moon,
  BookOpen,
  Plus,
  Menu,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { GITHUB_REPO_URL } from './Sidebar';
import type { RouteId } from '../../types/skill';

export function GithubIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.11.78-.25.78-.55 0-.27-.01-1.17-.02-2.12-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.25.45-2.28 1.19-3.08-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11.02 11.02 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04.74.8 1.19 1.83 1.19 3.08 0 4.41-2.69 5.38-5.25 5.67.41.35.78 1.05.78 2.12 0 1.53-.01 2.77-.01 3.14 0 .31.21.67.79.55C20.21 21.39 23.5 17.08 23.5 12 23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

export function StudioLogo({ size = 26 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="64" height="64" rx="14" fill="#09090B" stroke="#27272A" strokeWidth="2" />
      <path
        d="M22 18h14a4 4 0 0 1 4 4v4h-6v-2H22a2 2 0 0 0-2 2v12h-6V26a8 8 0 0 1 8-8Z"
        fill="#F4F4F5"
      />
      <path
        d="M42 46H28a4 4 0 0 1-4-4v-4h6v2h12a2 2 0 0 0 2-2V26h6v12a8 8 0 0 1-8 8Z"
        fill="#F4F4F5"
      />
      <rect x="40" y="14" width="10" height="10" rx="2.5" fill="#38BDF8" />
      <rect x="14" y="40" width="10" height="10" rx="2.5" fill="#38BDF8" />
    </svg>
  );
}

export function Topbar({
  theme,
  onToggleTheme,
  onOpenSearch,
  onNavigate,
  onNewSkill,
  onOpenMobileMenu,
  activeSkillName,
}: {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  onNavigate: (route: RouteId) => void;
  onNewSkill: () => void;
  onOpenMobileMenu: () => void;
  activeSkillName?: string;
}) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border-subtle bg-surface px-3 sm:px-4">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="flex h-8 w-8 items-center justify-center rounded-md text-fg-secondary hover:bg-hover hover:text-fg lg:hidden cursor-pointer"
        >
          <Menu className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('overview')}
          className="flex items-center gap-2.5 text-left cursor-pointer group shrink-0"
        >
          <StudioLogo size={26} />
          <div className="flex items-baseline gap-2">
            <span className="text-[14px] font-semibold tracking-tight text-fg">
              AgentSkill Studio
            </span>
            <span className="hidden xl:inline-block rounded border border-border-subtle bg-hover px-1.5 py-0.5 font-mono text-[10px] text-fg-muted">
              v1.0
            </span>
          </div>
        </button>

        {activeSkillName && (
          <div className="hidden md:flex items-center gap-2 pl-2 text-xs text-fg-muted min-w-0">
            <span>/</span>
            <button
              type="button"
              onClick={() => onNavigate('builder')}
              className="truncate max-w-[200px] font-mono text-fg-secondary hover:text-fg transition-colors cursor-pointer"
              title={`Active skill: ${activeSkillName}`}
            >
              {activeSkillName}
            </button>
          </div>
        )}
      </div>

      {/* Search trigger */}
      <div className="hidden sm:flex flex-1 justify-center max-w-md">
        <button
          type="button"
          onClick={onOpenSearch}
          className="flex h-8 w-full items-center justify-between rounded-md border border-border-subtle bg-canvas px-3 text-xs text-fg-muted hover:border-border-strong hover:text-fg-secondary transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" />
            <span>Search skills, templates, views…</span>
          </span>
          <kbd className="rounded border border-border-subtle bg-surface px-1.5 py-0.5 font-mono text-[10px] text-fg-muted">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        <Button
          variant="ghost"
          size="icon"
          onClick={onOpenSearch}
          className="sm:hidden"
          aria-label="Search"
          title="Search"
        >
          <Search className="h-4 w-4" />
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => onNavigate('docs')}
          className="hidden md:inline-flex"
          title="Documentation"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Docs</span>
        </Button>

        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noreferrer"
          aria-label="GitHub repository"
          title="View source on GitHub"
          className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-fg-secondary hover:bg-hover hover:text-fg transition-colors"
        >
          <GithubIcon className="h-4 w-4" />
          <span className="hidden xl:inline">GitHub</span>
        </a>

        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>

        <Button variant="primary" size="sm" onClick={onNewSkill} className="ml-1">
          <Plus className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">New Skill</span>
        </Button>
      </div>
    </header>
  );
}
