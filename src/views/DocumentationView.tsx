import { ExternalLink, Shield, Layers, FolderTree, CheckCircle2 } from 'lucide-react';
import { Card } from '../components/ui/Primitives';
import { Badge } from '../components/ui/Badge';
import { COMPATIBILITY_PROFILES } from '../core/compatibility';

export function DocumentationView() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-view">
      <div className="border-b border-border-subtle pb-4">
        <h1 className="text-xl font-semibold tracking-tight text-fg">Documentation</h1>
        <p className="mt-1 text-xs text-fg-secondary">
          Reference guide for the open{' '}
          <a
            href="https://agentskills.io/specification"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-0.5 text-accent hover:underline"
          >
            Agent Skills specification <ExternalLink className="h-3 w-3" />
          </a>{' '}
          and how AgentSkill Studio validates, scans, and stores packages locally.
        </p>
      </div>

      {/* Directory Layout */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center gap-2">
          <FolderTree className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-semibold text-fg">Standard Skill Directory Structure</h2>
        </div>
        <pre className="overflow-x-auto rounded-lg border border-border-subtle bg-canvas p-4 font-mono text-xs leading-relaxed text-fg-secondary">
{`my-skill/
├── SKILL.md          # Required: YAML frontmatter + Markdown instructions
├── scripts/          # Optional: executable helper code (never run by Studio)
├── references/       # Optional: focused docs loaded on demand
└── assets/           # Optional: templates, schemas, images, data files`}
        </pre>
      </Card>

      {/* Frontmatter Fields Table */}
      <Card className="overflow-hidden">
        <div className="flex items-center gap-2 border-b border-border-subtle px-5 py-3.5">
          <CheckCircle2 className="h-4 w-4 text-success" />
          <h2 className="text-sm font-semibold text-fg">SKILL.md Frontmatter Specification</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border-subtle bg-surface text-[11px] text-fg-muted">
              <tr>
                <th className="px-5 py-2.5 font-medium">Field</th>
                <th className="px-5 py-2.5 font-medium">Required</th>
                <th className="px-5 py-2.5 font-medium">Constraints</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              <tr>
                <td className="px-5 py-2.5 font-mono text-accent">name</td>
                <td className="px-5 py-2.5"><Badge variant="danger">Yes</Badge></td>
                <td className="px-5 py-2.5 text-fg-secondary">
                  1–64 chars. Lowercase letters, digits, hyphens only. No leading/trailing/consecutive hyphens. Must match parent directory name.
                </td>
              </tr>
              <tr>
                <td className="px-5 py-2.5 font-mono text-accent">description</td>
                <td className="px-5 py-2.5"><Badge variant="danger">Yes</Badge></td>
                <td className="px-5 py-2.5 text-fg-secondary">
                  1–1024 chars, non-empty. Explain both what the skill does and when agents should activate it.
                </td>
              </tr>
              <tr>
                <td className="px-5 py-2.5 font-mono text-fg">license</td>
                <td className="px-5 py-2.5"><Badge variant="neutral">No</Badge></td>
                <td className="px-5 py-2.5 text-fg-secondary">Short license name (e.g., MIT) or filename reference.</td>
              </tr>
              <tr>
                <td className="px-5 py-2.5 font-mono text-fg">compatibility</td>
                <td className="px-5 py-2.5"><Badge variant="neutral">No</Badge></td>
                <td className="px-5 py-2.5 text-fg-secondary">Max 500 chars. Environment requirements (product, packages, network access).</td>
              </tr>
              <tr>
                <td className="px-5 py-2.5 font-mono text-fg">metadata</td>
                <td className="px-5 py-2.5"><Badge variant="neutral">No</Badge></td>
                <td className="px-5 py-2.5 text-fg-secondary">Arbitrary map of string keys to string values (e.g., author, version).</td>
              </tr>
              <tr>
                <td className="px-5 py-2.5 font-mono text-fg">allowed-tools</td>
                <td className="px-5 py-2.5"><Badge variant="info">Experimental</Badge></td>
                <td className="px-5 py-2.5 text-fg-secondary">Space-separated list of pre-approved tools. Support varies by client.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      {/* Progressive Disclosure */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-semibold text-fg">Progressive Disclosure Budgets</h2>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 text-xs">
          <div className="rounded-md border border-border-subtle bg-canvas p-3.5">
            <div className="font-semibold text-fg">1. Discovery (~100 tokens)</div>
            <p className="mt-1 text-fg-secondary">
              Only <code>name</code> and <code>description</code> are loaded at startup across all installed skills.
            </p>
          </div>
          <div className="rounded-md border border-border-subtle bg-canvas p-3.5">
            <div className="font-semibold text-fg">2. Activation (&lt;5,000 tokens)</div>
            <p className="mt-1 text-fg-secondary">
              The full <code>SKILL.md</code> body loads on demand. Keep it focused and under 500 lines.
            </p>
          </div>
          <div className="rounded-md border border-border-subtle bg-canvas p-3.5">
            <div className="font-semibold text-fg">3. Resources (as needed)</div>
            <p className="mt-1 text-fg-secondary">
              Files in <code>references/</code>, <code>scripts/</code>, and <code>assets/</code> load only when referenced. Keep links one level deep.
            </p>
          </div>
        </div>
      </Card>

      {/* Verified Client Compatibility */}
      <Card className="overflow-hidden">
        <div className="border-b border-border-subtle px-5 py-3.5">
          <h2 className="text-sm font-semibold text-fg">Verified Client Compatibility Profiles</h2>
          <p className="mt-0.5 text-[11px] text-fg-muted">
            Clients listed on the official{' '}
            <a href="https://agentskills.io/home" target="_blank" rel="noreferrer" className="text-accent hover:underline">
              Agent Skills Client Showcase
            </a>
            . Install paths can vary by client version—consult each client's docs if customized.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border-subtle bg-surface text-[11px] text-fg-muted">
              <tr>
                <th className="px-5 py-2.5 font-medium">Client</th>
                <th className="px-5 py-2.5 font-medium">Common Skill Path</th>
                <th className="px-5 py-2.5 font-medium">allowed-tools</th>
                <th className="px-5 py-2.5 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {COMPATIBILITY_PROFILES.map((profile) => (
                <tr key={profile.id} className="hover:bg-hover/40">
                  <td className="px-5 py-2.5">
                    <div className="font-medium text-fg">{profile.name}</div>
                    <div className="text-[10.5px] text-fg-muted">{profile.vendor}</div>
                  </td>
                  <td className="px-5 py-2.5 font-mono text-[11px] text-fg-secondary">
                    {profile.directoryHint}
                  </td>
                  <td className="px-5 py-2.5">
                    <Badge variant={profile.supportsAllowedTools === 'experimental' ? 'info' : 'neutral'}>
                      {profile.supportsAllowedTools}
                    </Badge>
                  </td>
                  <td className="px-5 py-2.5 text-fg-secondary max-w-sm">{profile.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Privacy & Security */}
      <Card className="p-5 space-y-2">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-success" />
          <h2 className="text-sm font-semibold text-fg">Privacy & Static Analysis Guarantees</h2>
        </div>
        <ul className="list-disc space-y-1 pl-5 text-xs text-fg-secondary leading-relaxed">
          <li>Zero mandatory registration, backend, or API keys required.</li>
          <li>Imported files and ZIP archives are processed strictly inside your browser.</li>
          <li>All Markdown previews pass through <code>DOMPurify</code> with scripts and iframes stripped.</li>
          <li>The Security Scanner never executes imported code and flags heuristic risks for human review.</li>
          <li>Workspace skills persist locally inside IndexedDB until you export or delete them.</li>
        </ul>
      </Card>
    </div>
  );
}
