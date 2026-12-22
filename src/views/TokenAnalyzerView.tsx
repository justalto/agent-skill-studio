import { useMemo } from 'react';
import { Gauge, Info, CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Card, EmptyState } from '../components/ui/Primitives';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import type { RouteId, SkillProject } from '../types/skill';
import { analyzeSkillTokens, formatBytes } from '../core/tokenAnalyzer';

export function TokenAnalyzerView({
  skill,
  onNavigate,
}: {
  skill: SkillProject | null;
  onNavigate: (route: RouteId) => void;
}) {
  const analysis = useMemo(() => (skill ? analyzeSkillTokens(skill) : null), [skill]);

  if (!skill || !analysis) {
    return (
      <div className="mx-auto max-w-3xl py-10">
        <EmptyState
          icon={<Gauge className="h-5 w-5" />}
          title="Select a skill to analyze tokens"
          description="Inspect estimated token footprint, largest sections, and progressive-disclosure context usage."
          action={
            <Button variant="primary" size="sm" onClick={() => onNavigate('skills')}>
              Open My Skills
            </Button>
          }
        />
      </div>
    );
  }

  const chartData = analysis.sections.slice(0, 8).map((sec) => ({
    name: sec.name.length > 20 ? `${sec.name.slice(0, 19)}…` : sec.name,
    fullName: sec.name,
    tokens: sec.tokens,
  }));

  const budgetPct = Math.min(
    100,
    Math.round(
      (analysis.progressiveDisclosure.activationTokens /
        analysis.progressiveDisclosure.recommendedMaxActivation) *
        100
    )
  );

  return (
    <div className="mx-auto max-w-5xl space-y-5 animate-view">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-border-subtle pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-fg">Token Analyzer</h1>
          <p className="mt-1 text-xs text-fg-secondary">
            Estimated context footprint for <code className="font-mono text-fg">{skill.directoryName}/</code>
          </p>
        </div>
        <Badge variant={analysis.progressiveDisclosure.withinBudget ? 'success' : 'warning'}>
          {analysis.progressiveDisclosure.withinBudget ? (
            <>
              <CheckCircle2 className="h-3 w-3" /> Within 5K activation budget
            </>
          ) : (
            <>
              <AlertTriangle className="h-3 w-3" /> Above 5K recommendation
            </>
          )}
        </Badge>
      </div>

      {/* Methodology Note */}
      <div className="flex items-start gap-3 rounded-lg border border-border-subtle bg-surface p-3.5 text-xs leading-relaxed text-fg-secondary">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
        <p>{analysis.methodology}</p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <div className="text-xs text-fg-secondary">Est. total tokens</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-fg">
            {analysis.totalTokens.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-fg-muted">
            {analysis.progressiveDisclosure.activationTokens.toLocaleString()} in SKILL.md
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-fg-secondary">Characters</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-fg">
            {analysis.characters.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-fg-muted">{analysis.lines} lines</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-fg-secondary">Word count</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-fg">
            {analysis.words.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-fg-muted">SKILL.md total</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-fg-secondary">Markdown size</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-fg">
            {formatBytes(analysis.markdownSizeBytes)}
          </div>
          <div className="mt-1 text-[11px] text-fg-muted">
            {formatBytes(analysis.totalPackageBytes)} full package
          </div>
        </Card>
      </div>

      {/* Chart + Context Windows */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-4 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-fg">Token Distribution by Section</h2>
            <span className="text-[11px] text-fg-muted">Top {chartData.length} sections</span>
          </div>
          {chartData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-xs text-fg-muted">
              No text sections to chart.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 20, top: 4, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                    axisLine={{ stroke: 'var(--border-subtle)' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={130}
                    tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--bg-hover)' }}
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 8,
                      fontSize: 12,
                      color: 'var(--text-primary)',
                    }}
                    formatter={(val) => [`~${Number(val).toLocaleString()} tokens`, 'Estimate']}
                  />
                  <Bar dataKey="tokens" fill="var(--accent)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="p-4 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-fg">Progressive Disclosure</h2>
            <p className="mt-0.5 text-[11px] text-fg-muted">
              Spec targets ~100 tokens at discovery and &lt;5,000 tokens at activation.
            </p>
          </div>

          <div className="space-y-3">
            <div className="rounded-md border border-border-subtle bg-canvas p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-fg-secondary">Discovery (metadata)</span>
                <span className="font-mono font-semibold text-fg">
                  ~{analysis.progressiveDisclosure.discoveryTokens} tok
                </span>
              </div>
              <p className="mt-1 text-[10.5px] text-fg-muted">
                Loaded at agent startup from name + description.
              </p>
            </div>

            <div className="rounded-md border border-border-subtle bg-canvas p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-fg-secondary">Activation (SKILL.md)</span>
                <span className="font-mono font-semibold text-fg">
                  ~{analysis.progressiveDisclosure.activationTokens} / 5,000
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-hover">
                <div
                  className={`h-full rounded-full ${
                    analysis.progressiveDisclosure.withinBudget ? 'bg-success' : 'bg-warning'
                  }`}
                  style={{ width: `${budgetPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="border-t border-border-subtle pt-3 space-y-2.5">
            <h3 className="text-xs font-semibold text-fg">Est. Context Usage</h3>
            {analysis.contextUsage.map((ctx) => (
              <div key={ctx.windowLabel} className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-fg-secondary">{ctx.windowLabel}</span>
                  <span className="font-mono text-fg">{ctx.percent.toFixed(2)}%</span>
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-hover">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${Math.max(1, Math.min(100, ctx.percent * 2))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Largest Sections Table */}
      <Card className="overflow-hidden">
        <div className="border-b border-border-subtle px-4 py-3">
          <h2 className="text-sm font-semibold text-fg">Largest Sections Breakdown</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border-subtle bg-surface text-[11px] text-fg-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">Section / File</th>
                <th className="px-4 py-2.5 font-medium text-right">Est. Tokens</th>
                <th className="px-4 py-2.5 font-medium text-right">Words</th>
                <th className="px-4 py-2.5 font-medium text-right">Characters</th>
                <th className="px-4 py-2.5 font-medium text-right">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {analysis.sections.map((s) => (
                <tr key={s.name} className="hover:bg-hover/40">
                  <td className="px-4 py-2.5 font-mono text-fg">{s.name}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-fg">
                    {s.tokens.toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-fg-secondary">
                    {s.words.toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-fg-secondary">
                    {s.characters.toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-fg-muted">
                    {s.sharePercent}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
