import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type {
  ActivityEvent,
  AppSettings,
  ImportParseResult,
  RouteId,
  SkillFile,
  SkillProject,
  SkillTemplate,
  TestScenario,
} from './types/skill';
import {
  DEFAULT_SETTINGS,
  appendActivity,
  clearAllWorkspaceData,
  deleteSkillRecord,
  loadActivityLog,
  loadAllSkills,
  loadSettings,
  saveSettings,
  saveSkill,
} from './db/storage';
import { SKILL_TEMPLATES } from './data/templates';
import { validateSkill } from './core/validator';
import { scanSkillSecurity } from './core/securityScanner';
import { getUtf8ByteLength, serializeSkillMd, slugifySkillName } from './core/skillParser';
import { createId } from './lib/utils';
import { Sidebar, NAV_ITEMS } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { CommandSearch } from './components/layout/CommandSearch';
import { ImportModal } from './components/import/ImportModal';
import { OverviewView } from './views/OverviewView';
import { MySkillsView } from './views/MySkillsView';
import { SkillBuilderView } from './views/SkillBuilderView';
import { ValidatorView } from './views/ValidatorView';
import { SecurityScannerView } from './views/SecurityScannerView';
import { TokenAnalyzerView } from './views/TokenAnalyzerView';
import { TestScenariosView } from './views/TestScenariosView';
import { TemplatesView } from './views/TemplatesView';
import { DocumentationView } from './views/DocumentationView';
import { SettingsView } from './views/SettingsView';

const VALID_ROUTES = new Set<RouteId>(NAV_ITEMS.map((i) => i.id));

function readHashRoute(): RouteId {
  const raw = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase() as RouteId;
  return VALID_ROUTES.has(raw) ? raw : 'overview';
}

function buildInitialSampleSkills(): SkillProject[] {
  const now = Date.now();
  const codeReview = SKILL_TEMPLATES[0];
  const sampleOne: SkillProject = {
    id: 'sample-code-review',
    directoryName: codeReview.directoryName,
    skillMd: codeReview.skillMd,
    files: codeReview.files,
    testScenarios: codeReview.sampleScenarios.map((sc, i) => ({
      ...sc,
      id: `sample-test-${i + 1}`,
      createdAt: new Date(now - 3_600_000).toISOString(),
      updatedAt: new Date(now - 3_600_000).toISOString(),
    })),
    createdAt: new Date(now - 7_200_000).toISOString(),
    updatedAt: new Date(now - 1_800_000).toISOString(),
    analyzedAt: new Date(now - 1_800_000).toISOString(),
    source: 'sample',
  };

  // A second realistic sample with an intentional warning + broken link so users can try Validator immediately
  const sampleTwo: SkillProject = {
    id: 'sample-release-helper',
    directoryName: 'release-notes-helper',
    skillMd: `---
name: release-notes-helper
description: Drafts concise changelog entries from git commits.
license: MIT
metadata:
  version: "0.2.0"
---

# Release Notes Helper

Draft readable release notes grouped by Added, Changed, and Fixed.

## Workflow

1. Read commits since the latest git tag.
2. Follow [our tone guide](references/TONE_GUIDE.md) when rewriting technical commits.
3. Group entries clearly and omit internal merge noise.
`,
    files: [],
    testScenarios: [],
    createdAt: new Date(now - 14_400_000).toISOString(),
    updatedAt: new Date(now - 5_400_000).toISOString(),
    analyzedAt: new Date(now - 5_400_000).toISOString(),
    source: 'sample',
  };

  return [sampleOne, sampleTwo];
}

export function App() {
  const [route, setRoute] = useState<RouteId>(() => readHashRoute());
  const [skills, setSkills] = useState<SkillProject[]>([]);
  const [activeSkillId, setActiveSkillId] = useState<string | null>(null);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);

  const [searchOpen, setSearchOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');
  const [toast, setToast] = useState<string | null>(null);
  const [jumpTarget, setJumpTarget] = useState<{ filePath?: string; line?: number } | null>(null);

  // Undo/redo stacks for active skill SKILL.md
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const saveTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const navigate = useCallback((next: RouteId) => {
    setRoute(next);
    window.location.hash = next === 'overview' ? '#/' : `#/${next}`;
  }, []);

  useEffect(() => {
    const onHash = () => setRoute(readHashRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Global Cmd/Ctrl + K search shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Hydrate workspace from IndexedDB
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [storedSkills, storedActivity, storedSettings] = await Promise.all([
        loadAllSkills(),
        loadActivityLog(),
        loadSettings(),
      ]);

      if (cancelled) return;
      setSettings(storedSettings);

      if (storedSkills.length === 0 && !localStorage.getItem('agentskill-studio-seeded')) {
        const samples = buildInitialSampleSkills();
        for (const s of samples) {
          await saveSkill(s);
        }
        const seedEvent: ActivityEvent = {
          id: createId('act'),
          type: 'created',
          skillId: samples[0].id,
          skillName: 'workspace',
          summary: 'Initialized local workspace with 2 sample skills',
          timestamp: new Date().toISOString(),
        };
        await appendActivity(seedEvent);
        localStorage.setItem('agentskill-studio-seeded', '1');
        setSkills(samples);
        setActiveSkillId(samples[0].id);
        setHistory([samples[0].skillMd]);
        setHistoryIndex(0);
        setActivity([seedEvent]);
      } else {
        setSkills(storedSkills);
        if (storedSkills[0]) {
          setActiveSkillId(storedSkills[0].id);
          setHistory([storedSkills[0].skillMd]);
          setHistoryIndex(0);
        }
        setActivity(storedActivity);
      }
      setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Apply dark/light theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    root.classList.add(settings.theme);
  }, [settings.theme]);

  const activeSkill = useMemo(
    () => skills.find((s) => s.id === activeSkillId) ?? null,
    [skills, activeSkillId]
  );

  const activeValidation = useMemo(
    () => (activeSkill ? validateSkill(activeSkill) : null),
    [activeSkill]
  );
  const activeSecurity = useMemo(
    () => (activeSkill ? scanSkillSecurity(activeSkill) : null),
    [activeSkill]
  );

  const logEvent = useCallback(
    async (event: Omit<ActivityEvent, 'id' | 'timestamp'>) => {
      const full: ActivityEvent = {
        ...event,
        id: createId('act'),
        timestamp: new Date().toISOString(),
      };
      setActivity((prev) => [full, ...prev].slice(0, 30));
      await appendActivity(full).catch(() => {});
    },
    []
  );

  const persistSkillDebounced = useCallback(
    (project: SkillProject) => {
      setSaveStatus('saving');
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(async () => {
        await saveSkill(project).catch(() => {});
        setSaveStatus('saved');
      }, settings.autoSaveDelayMs);
    },
    [settings.autoSaveDelayMs]
  );

  const selectSkill = useCallback(
    (id: string) => {
      setActiveSkillId(id);
      const found = skills.find((s) => s.id === id);
      if (found) {
        setHistory([found.skillMd]);
        setHistoryIndex(0);
      }
      setJumpTarget(null);
    },
    [skills]
  );

  const updateActiveSkill = useCallback(
    (updater: (prev: SkillProject) => SkillProject) => {
      if (!activeSkillId) return;
      setSkills((prev) =>
        prev.map((item) => {
          if (item.id !== activeSkillId) return item;
          const next = updater({
            ...item,
            updatedAt: new Date().toISOString(),
            analyzedAt: new Date().toISOString(),
          });
          persistSkillDebounced(next);
          return next;
        })
      );
    },
    [activeSkillId, persistSkillDebounced]
  );

  const handleUpdateSkillMd = useCallback(
    (nextMd: string) => {
      updateActiveSkill((prev) => ({ ...prev, skillMd: nextMd }));
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        if (sliced[sliced.length - 1] === nextMd) return sliced;
        const next = [...sliced, nextMd].slice(-40);
        setHistoryIndex(next.length - 1);
        return next;
      });
    },
    [updateActiveSkill, historyIndex]
  );

  const handleUndo = useCallback(() => {
    if (historyIndex <= 0) return;
    const targetIdx = historyIndex - 1;
    const md = history[targetIdx];
    setHistoryIndex(targetIdx);
    updateActiveSkill((prev) => ({ ...prev, skillMd: md }));
  }, [history, historyIndex, updateActiveSkill]);

  const handleRedo = useCallback(() => {
    if (historyIndex >= history.length - 1) return;
    const targetIdx = historyIndex + 1;
    const md = history[targetIdx];
    setHistoryIndex(targetIdx);
    updateActiveSkill((prev) => ({ ...prev, skillMd: md }));
  }, [history, historyIndex, updateActiveSkill]);

  const handleNewSkill = useCallback(async () => {
    const suffix = skills.length + 1;
    const slug = `custom-skill-${suffix}`;
    const now = new Date().toISOString();
    const fm: Record<string, unknown> = {
      name: slug,
      description: 'Describe what this skill does and when AI coding agents should use it.',
      license: settings.defaultLicense || 'MIT',
    };
    if (settings.defaultAuthor.trim()) {
      fm.metadata = { author: settings.defaultAuthor.trim(), version: '0.1.0' };
    }
    const created: SkillProject = {
      id: createId('skill'),
      directoryName: slug,
      skillMd: serializeSkillMd(
        fm,
        `# ${slug}\n\nProvide clear, step-by-step instructions for the agent.\n\n## Workflow\n\n1. Inspect relevant files and constraints first.\n2. Execute the task following repository conventions.\n3. Verify results before responding.\n\n## Examples\n\n**Input:** Describe a sample request.\n**Output:** Describe the expected response format.\n`
      ),
      files: [],
      testScenarios: [],
      createdAt: now,
      updatedAt: now,
      analyzedAt: now,
      source: 'created',
    };

    await saveSkill(created).catch(() => {});
    setSkills((prev) => [created, ...prev]);
    setActiveSkillId(created.id);
    setHistory([created.skillMd]);
    setHistoryIndex(0);
    navigate('builder');
    notify(`Created ${slug}`);
    logEvent({
      type: 'created',
      skillId: created.id,
      skillName: created.directoryName,
      summary: 'Created new skill package',
    });
  }, [skills.length, settings, navigate, notify, logEvent]);

  const handleUseTemplate = useCallback(
    async (template: SkillTemplate) => {
      const now = new Date().toISOString();
      const created: SkillProject = {
        id: createId('skill'),
        directoryName: template.directoryName,
        skillMd: template.skillMd,
        files: template.files.map((f) => ({ ...f })),
        testScenarios: template.sampleScenarios.map((sc) => ({
          ...sc,
          id: createId('test'),
          createdAt: now,
          updatedAt: now,
        })),
        createdAt: now,
        updatedAt: now,
        analyzedAt: now,
        source: 'template',
      };
      await saveSkill(created).catch(() => {});
      setSkills((prev) => [created, ...prev]);
      setActiveSkillId(created.id);
      setHistory([created.skillMd]);
      setHistoryIndex(0);
      navigate('builder');
      notify(`Created from "${template.title}" template`);
      logEvent({
        type: 'template',
        skillId: created.id,
        skillName: created.directoryName,
        summary: `Initialized from "${template.title}" template`,
      });
    },
    [navigate, notify, logEvent]
  );

  const handleImportResult = useCallback(
    async (result: ImportParseResult) => {
      const now = new Date().toISOString();
      const slug = slugifySkillName(result.directoryName) || 'imported-skill';
      const created: SkillProject = {
        id: createId('skill'),
        directoryName: slug,
        skillMd: result.skillMd,
        files: result.files,
        testScenarios: [],
        importWarnings: result.warnings,
        createdAt: now,
        updatedAt: now,
        analyzedAt: now,
        source: 'imported',
      };
      await saveSkill(created).catch(() => {});
      setSkills((prev) => [created, ...prev]);
      setActiveSkillId(created.id);
      setHistory([created.skillMd]);
      setHistoryIndex(0);
      navigate(result.errors.length > 0 ? 'validator' : 'builder');
      notify(`Imported ${slug} (${result.files.length + 1} file(s))`);
      logEvent({
        type: 'imported',
        skillId: created.id,
        skillName: slug,
        summary: `Imported locally (${result.files.length + 1} file(s))`,
      });
    },
    [navigate, notify, logEvent]
  );

  const handleDuplicateSkill = useCallback(
    async (id: string) => {
      const target = skills.find((s) => s.id === id);
      if (!target) return;
      const now = new Date().toISOString();
      const copy: SkillProject = {
        ...target,
        id: createId('skill'),
        directoryName: `${target.directoryName}-copy`,
        files: target.files.map((f) => ({ ...f })),
        testScenarios: target.testScenarios.map((sc) => ({ ...sc, id: createId('test') })),
        createdAt: now,
        updatedAt: now,
        source: 'created',
      };
      await saveSkill(copy).catch(() => {});
      setSkills((prev) => [copy, ...prev]);
      notify(`Duplicated ${target.directoryName}`);
    },
    [skills, notify]
  );

  const handleDeleteSkill = useCallback(
    async (id: string) => {
      const target = skills.find((s) => s.id === id);
      if (!target) return;
      await deleteSkillRecord(id).catch(() => {});
      const remaining = skills.filter((s) => s.id !== id);
      setSkills(remaining);
      if (activeSkillId === id) {
        const next = remaining[0] ?? null;
        setActiveSkillId(next?.id ?? null);
        setHistory(next ? [next.skillMd] : []);
        setHistoryIndex(next ? 0 : -1);
      }
      notify(`Deleted ${target.directoryName}`);
      logEvent({
        type: 'deleted',
        skillName: target.directoryName,
        summary: 'Removed from local workspace',
      });
    },
    [skills, activeSkillId, notify, logEvent]
  );

  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next).catch(() => {});
      return next;
    });
  }, []);

  const handleResetWorkspace = useCallback(async () => {
    await clearAllWorkspaceData().catch(() => {});
    localStorage.setItem('agentskill-studio-seeded', '1');
    setSkills([]);
    setActivity([]);
    setActiveSkillId(null);
    setHistory([]);
    setHistoryIndex(-1);
    notify('Cleared local workspace');
  }, [notify]);

  const handleJumpToEditor = useCallback(
    (target: { filePath?: string; line?: number }) => {
      setJumpTarget(target);
      navigate('builder');
    },
    [navigate]
  );

  if (!hydrated) {
    return (
      <div className="flex h-screen items-center justify-center bg-canvas text-xs text-fg-muted">
        Loading local workspace…
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-canvas text-fg overflow-hidden">
      <Topbar
        theme={settings.theme}
        onToggleTheme={() =>
          handleUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
        }
        onOpenSearch={() => setSearchOpen(true)}
        onNavigate={navigate}
        onNewSkill={handleNewSkill}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        activeSkillName={activeSkill?.directoryName}
      />

      <div className="flex flex-1 min-h-0 overflow-hidden">
        <Sidebar
          activeRoute={route}
          onNavigate={navigate}
          errorCount={activeValidation?.errorCount ?? 0}
          securityCount={activeSecurity?.findings.length ?? 0}
          skillCount={skills.length}
          showStarBanner={settings.showStarBanner}
          onDismissStarBanner={() => handleUpdateSettings({ showStarBanner: false })}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <main className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 lg:px-7">
          {route === 'overview' && (
            <OverviewView
              skills={skills}
              activity={activity}
              onNavigate={navigate}
              onNewSkill={handleNewSkill}
              onOpenImport={() => setImportOpen(true)}
              onSelectSkill={selectSkill}
            />
          )}

          {route === 'skills' && (
            <MySkillsView
              skills={skills}
              activeSkillId={activeSkillId}
              onSelectSkill={selectSkill}
              onNavigate={navigate}
              onNewSkill={handleNewSkill}
              onOpenImport={() => setImportOpen(true)}
              onDuplicateSkill={handleDuplicateSkill}
              onDeleteSkill={handleDeleteSkill}
              onNotify={notify}
            />
          )}

          {route === 'builder' && (
            <SkillBuilderView
              skill={activeSkill}
              onUpdateSkillMd={handleUpdateSkillMd}
              onUpdateDirectoryName={(name) =>
                updateActiveSkill((prev) => ({ ...prev, directoryName: name }))
              }
              onAddFile={(file: SkillFile) => {
                updateActiveSkill((prev) => ({ ...prev, files: [...prev.files, file] }));
                notify(`Added ${file.path}`);
              }}
              onUpdateFile={(path, content) =>
                updateActiveSkill((prev) => ({
                  ...prev,
                  files: prev.files.map((f) =>
                    f.path === path
                      ? { ...f, content, sizeBytes: getUtf8ByteLength(content) }
                      : f
                  ),
                }))
              }
              onDeleteFile={(path) => {
                updateActiveSkill((prev) => ({
                  ...prev,
                  files: prev.files.filter((f) => f.path !== path),
                }));
                notify(`Removed ${path}`);
              }}
              canUndo={historyIndex > 0}
              canRedo={historyIndex < history.length - 1}
              onUndo={handleUndo}
              onRedo={handleRedo}
              saveStatus={saveStatus}
              jumpTarget={jumpTarget}
              onClearJumpTarget={() => setJumpTarget(null)}
              onNavigate={navigate}
              onNewSkill={handleNewSkill}
              onNotify={notify}
            />
          )}

          {route === 'validator' && (
            <ValidatorView
              skill={activeSkill}
              onJumpToEditor={handleJumpToEditor}
              onNavigate={navigate}
              onNotify={notify}
            />
          )}

          {route === 'security' && (
            <SecurityScannerView
              skill={activeSkill}
              onJumpToEditor={handleJumpToEditor}
              onNavigate={navigate}
            />
          )}

          {route === 'tokens' && (
            <TokenAnalyzerView skill={activeSkill} onNavigate={navigate} />
          )}

          {route === 'tests' && (
            <TestScenariosView
              skill={activeSkill}
              onSaveScenario={(scenario: TestScenario) => {
                updateActiveSkill((prev) => {
                  const exists = prev.testScenarios.some((s) => s.id === scenario.id);
                  return {
                    ...prev,
                    testScenarios: exists
                      ? prev.testScenarios.map((s) => (s.id === scenario.id ? scenario : s))
                      : [...prev.testScenarios, scenario],
                  };
                });
                notify(`Saved scenario "${scenario.name}"`);
              }}
              onDuplicateScenario={(id) => {
                updateActiveSkill((prev) => {
                  const found = prev.testScenarios.find((s) => s.id === id);
                  if (!found) return prev;
                  return {
                    ...prev,
                    testScenarios: [
                      ...prev.testScenarios,
                      {
                        ...found,
                        id: createId('test'),
                        name: `${found.name} (copy)`,
                        updatedAt: new Date().toISOString(),
                      },
                    ],
                  };
                });
                notify('Duplicated test scenario');
              }}
              onDeleteScenario={(id) => {
                updateActiveSkill((prev) => ({
                  ...prev,
                  testScenarios: prev.testScenarios.filter((s) => s.id !== id),
                }));
                notify('Deleted test scenario');
              }}
              onNavigate={navigate}
              onNotify={notify}
            />
          )}

          {route === 'templates' && (
            <TemplatesView onUseTemplate={handleUseTemplate} onNotify={notify} />
          )}

          {route === 'docs' && <DocumentationView />}

          {route === 'settings' && (
            <SettingsView
              settings={settings}
              activeSkill={activeSkill}
              skillCount={skills.length}
              onUpdateSettings={handleUpdateSettings}
              onResetWorkspace={handleResetWorkspace}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <CommandSearch
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        skills={skills}
        templates={SKILL_TEMPLATES}
        onNavigate={navigate}
        onSelectSkill={selectSkill}
        onUseTemplate={handleUseTemplate}
      />

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={handleImportResult}
      />

      {/* Toast notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-lg border border-border-strong bg-surface px-3.5 py-2.5 text-xs font-medium text-fg shadow-[var(--shadow-lg)] animate-view"
        >
          <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
