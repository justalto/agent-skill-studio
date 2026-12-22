import { useState } from 'react';
import {
  Plus,
  FlaskConical,
  Copy,
  Trash2,
  Pencil,
  Download,
  Info,
  FileText,
} from 'lucide-react';
import { Card, Input, Textarea, EmptyState } from '../components/ui/Primitives';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Dialog } from '../components/ui/Dialog';
import type { RouteId, SkillProject, TestScenario } from '../types/skill';
import {
  downloadTestPlanMarkdown,
  downloadTestScenariosJson,
  generateTestPlanMarkdown,
} from '../core/exporter';
import { createId } from '../lib/utils';

const EMPTY_FORM = {
  name: '',
  userInput: '',
  expectedBehavior: '',
  expectedOutput: '',
  notes: '',
};

export function TestScenariosView({
  skill,
  onSaveScenario,
  onDuplicateScenario,
  onDeleteScenario,
  onNavigate,
  onNotify,
}: {
  skill: SkillProject | null;
  onSaveScenario: (scenario: TestScenario) => void;
  onDuplicateScenario: (id: string) => void;
  onDeleteScenario: (id: string) => void;
  onNavigate: (route: RouteId) => void;
  onNotify: (msg: string) => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  if (!skill) {
    return (
      <div className="mx-auto max-w-3xl py-10">
        <EmptyState
          icon={<FlaskConical className="h-5 w-5" />}
          title="Select a skill to author test plans"
          description="Create structured evaluation scenarios to review expected agent behavior manually or in your own test harness."
          action={
            <Button variant="primary" size="sm" onClick={() => onNavigate('skills')}>
              Open My Skills
            </Button>
          }
        />
      </div>
    );
  }

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (s: TestScenario) => {
    setEditingId(s.id);
    setForm({
      name: s.name,
      userInput: s.userInput,
      expectedBehavior: s.expectedBehavior,
      expectedOutput: s.expectedOutput,
      notes: s.notes,
    });
    setModalOpen(true);
  };

  const handleSubmit = () => {
    if (!form.name.trim()) return;
    const now = new Date().toISOString();
    const existing = editingId
      ? skill.testScenarios.find((s) => s.id === editingId)
      : undefined;
    onSaveScenario({
      id: existing?.id ?? createId('test'),
      name: form.name.trim(),
      userInput: form.userInput.trim(),
      expectedBehavior: form.expectedBehavior.trim(),
      expectedOutput: form.expectedOutput.trim(),
      notes: form.notes.trim(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    });
    setModalOpen(false);
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 animate-view">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-border-subtle pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-fg">Test Scenarios</h1>
            <Badge variant="neutral">{skill.testScenarios.length} planned</Badge>
          </div>
          <p className="mt-1 text-xs text-fg-secondary">
            Author repeatable evaluation specs for <code className="font-mono text-fg">{skill.directoryName}/</code>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setPlanOpen(true)}
            disabled={skill.testScenarios.length === 0}
          >
            <FileText className="h-3.5 w-3.5" /> Preview Plan
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              downloadTestScenariosJson(skill);
              onNotify('Exported test scenarios (.json)');
            }}
          >
            <Download className="h-3.5 w-3.5" /> JSON
          </Button>
          <Button variant="primary" size="sm" onClick={openNew}>
            <Plus className="h-3.5 w-3.5" /> Add Scenario
          </Button>
        </div>
      </div>

      {/* Honest Disclaimer */}
      <div className="flex items-start gap-3 rounded-lg border border-border-subtle bg-surface p-3.5 text-xs leading-relaxed text-fg-secondary">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
        <p>
          Test scenarios are structured <strong>evaluation plans</strong>, not live execution results.
          Authoring or exporting a scenario does not indicate that an AI agent has executed or passed it.
        </p>
      </div>

      {/* Scenario List */}
      {skill.testScenarios.length === 0 ? (
        <EmptyState
          icon={<FlaskConical className="h-5 w-5" />}
          title="No test scenarios authored yet"
          description="Capture realistic user inputs, expected behavior, and output criteria so you can evaluate skill updates consistently."
          action={
            <Button variant="primary" size="sm" onClick={openNew}>
              <Plus className="h-3.5 w-3.5" /> Create First Scenario
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {skill.testScenarios.map((s, idx) => (
            <Card key={s.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="rounded border border-border-subtle bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-fg-muted">
                    #{idx + 1}
                  </span>
                  <h3 className="truncate text-sm font-semibold text-fg">{s.name}</h3>
                  <Badge variant="neutral">planned</Badge>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button variant="ghost" size="xs" title="Edit" onClick={() => openEdit(s)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="xs"
                    title="Duplicate"
                    onClick={() => onDuplicateScenario(s.id)}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="xs"
                    title="Delete"
                    className="hover:text-danger"
                    onClick={() => onDeleteScenario(s.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-md border border-border-subtle bg-canvas p-3">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-fg-muted">
                    User Input
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-xs text-fg-secondary">
                    {s.userInput || '—'}
                  </p>
                </div>
                <div className="rounded-md border border-border-subtle bg-canvas p-3">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-fg-muted">
                    Expected Behavior
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-xs text-fg-secondary">
                    {s.expectedBehavior || '—'}
                  </p>
                </div>
              </div>

              {(s.expectedOutput || s.notes) && (
                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
                  {s.expectedOutput && (
                    <div>
                      <span className="font-medium text-fg">Expected output: </span>
                      <span className="text-fg-secondary">{s.expectedOutput}</span>
                    </div>
                  )}
                  {s.notes && (
                    <div>
                      <span className="font-medium text-fg">Notes: </span>
                      <span className="text-fg-muted">{s.notes}</span>
                    </div>
                  )}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Test Scenario' : 'New Test Scenario'}
        description="Define what prompt triggers the skill and what good behavior looks like."
        maxWidth="max-w-xl"
      >
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-fg-secondary">
              Scenario name <span className="text-danger">*</span>
            </label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Flags missing input validation in API route"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg-secondary">
              User input / prompt
            </label>
            <Textarea
              rows={3}
              value={form.userInput}
              onChange={(e) => setForm({ ...form, userInput: e.target.value })}
              placeholder="Paste a representative request a developer would give the agent..."
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg-secondary">
              Expected behavior
            </label>
            <Textarea
              rows={2}
              value={form.expectedBehavior}
              onChange={(e) => setForm({ ...form, expectedBehavior: e.target.value })}
              placeholder="Describe steps the agent should take (and mistakes it should avoid)..."
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg-secondary">
              Expected output characteristics
            </label>
            <Textarea
              rows={2}
              value={form.expectedOutput}
              onChange={(e) => setForm({ ...form, expectedOutput: e.target.value })}
              placeholder="Format, tone, citations, structure, edge-case handling..."
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg-secondary">Notes</label>
            <Input
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Optional evaluation caveats or context"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSubmit} disabled={!form.name.trim()}>
              {editingId ? 'Save Changes' : 'Add Scenario'}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Markdown Test Plan Preview */}
      <Dialog
        open={planOpen}
        onClose={() => setPlanOpen(false)}
        title="Generated Test Plan"
        description="Human-readable Markdown checklist ready to paste into a PR or evaluation doc."
        maxWidth="max-w-2xl"
      >
        <pre className="max-h-[55vh] overflow-auto rounded-md border border-border-subtle bg-canvas p-4 font-mono text-xs leading-relaxed text-fg-secondary whitespace-pre-wrap">
          {generateTestPlanMarkdown(skill)}
        </pre>
        <div className="mt-4 flex justify-end gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              await navigator.clipboard.writeText(generateTestPlanMarkdown(skill));
              onNotify('Copied test plan Markdown');
            }}
          >
            <Copy className="h-3.5 w-3.5" /> Copy Markdown
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              downloadTestPlanMarkdown(skill);
              onNotify('Downloaded test plan (.md)');
            }}
          >
            <Download className="h-3.5 w-3.5" /> Download .md
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
