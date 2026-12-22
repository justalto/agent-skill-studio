import { dump as yamlDump, JSON_SCHEMA, load as yamlLoad } from 'js-yaml';
import type { SkillFile, SkillFileCategory, SkillFrontmatter } from '../types/skill';

export interface ParsedSkillMd {
  hasFrontmatter: boolean;
  frontmatterRaw: string;
  frontmatter: SkillFrontmatter | null;
  frontmatterStartLine: number;
  frontmatterEndLine: number;
  body: string;
  bodyStartLine: number;
  yamlError?: {
    message: string;
    line?: number;
  };
}

/**
 * Splits a SKILL.md string into YAML frontmatter and Markdown body while
 * preserving accurate 1-indexed line numbers for diagnostics.
 */
export function parseSkillMd(content: string): ParsedSkillMd {
  const normalized = content.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');

  if (lines.length === 0 || lines[0].trim() !== '---') {
    return {
      hasFrontmatter: false,
      frontmatterRaw: '',
      frontmatter: null,
      frontmatterStartLine: 0,
      frontmatterEndLine: 0,
      body: normalized,
      bodyStartLine: 1,
    };
  }

  let endIdx = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === '---' || lines[i].trim() === '...') {
      endIdx = i;
      break;
    }
  }

  if (endIdx === -1) {
    return {
      hasFrontmatter: true,
      frontmatterRaw: lines.slice(1).join('\n'),
      frontmatter: null,
      frontmatterStartLine: 1,
      frontmatterEndLine: lines.length,
      body: '',
      bodyStartLine: lines.length + 1,
      yamlError: {
        message: 'YAML frontmatter block is not closed with a trailing "---" delimiter.',
        line: 1,
      },
    };
  }

  const frontmatterRaw = lines.slice(1, endIdx).join('\n');
  const body = lines.slice(endIdx + 1).join('\n');

  try {
    const loaded = yamlLoad(frontmatterRaw, { schema: JSON_SCHEMA });
    if (loaded === null || loaded === undefined) {
      return {
        hasFrontmatter: true,
        frontmatterRaw,
        frontmatter: null,
        frontmatterStartLine: 1,
        frontmatterEndLine: endIdx + 1,
        body,
        bodyStartLine: endIdx + 2,
        yamlError: {
          message: 'YAML frontmatter is empty. Add at least "name" and "description".',
          line: 2,
        },
      };
    }

    if (typeof loaded !== 'object' || Array.isArray(loaded)) {
      return {
        hasFrontmatter: true,
        frontmatterRaw,
        frontmatter: null,
        frontmatterStartLine: 1,
        frontmatterEndLine: endIdx + 1,
        body,
        bodyStartLine: endIdx + 2,
        yamlError: {
          message: 'YAML frontmatter must be a key-value mapping (object).',
          line: 2,
        },
      };
    }

    return {
      hasFrontmatter: true,
      frontmatterRaw,
      frontmatter: loaded as SkillFrontmatter,
      frontmatterStartLine: 1,
      frontmatterEndLine: endIdx + 1,
      body,
      bodyStartLine: endIdx + 2,
    };
  } catch (err) {
    const e = err as { message?: string; mark?: { line?: number } };
    return {
      hasFrontmatter: true,
      frontmatterRaw,
      frontmatter: null,
      frontmatterStartLine: 1,
      frontmatterEndLine: endIdx + 1,
      body,
      bodyStartLine: endIdx + 2,
      yamlError: {
        message: e.message ? e.message.split('\n')[0] : 'Invalid YAML syntax.',
        line: typeof e.mark?.line === 'number' ? e.mark.line + 2 : 2,
      },
    };
  }
}

/**
 * Finds the 1-indexed line number where a top-level YAML key appears inside SKILL.md.
 */
export function findFrontmatterKeyLine(content: string, key: string): number {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  if (lines[0]?.trim() !== '---') return 1;
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`^${escaped}\\s*:`);
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === '---') break;
    if (re.test(lines[i])) return i + 1;
  }
  return 2;
}

/**
 * Serializes a frontmatter object and Markdown body back into a clean SKILL.md string.
 */
export function serializeSkillMd(
  frontmatter: Partial<SkillFrontmatter>,
  body: string
): string {
  const ordered: Record<string, unknown> = {};
  if (frontmatter.name !== undefined) ordered.name = frontmatter.name;
  if (frontmatter.description !== undefined) ordered.description = frontmatter.description;
  if (frontmatter.license) ordered.license = frontmatter.license;
  if (frontmatter.compatibility) ordered.compatibility = frontmatter.compatibility;
  if (frontmatter['allowed-tools']) ordered['allowed-tools'] = frontmatter['allowed-tools'];
  if (frontmatter.metadata && Object.keys(frontmatter.metadata).length > 0) {
    ordered.metadata = frontmatter.metadata;
  }

  for (const [k, v] of Object.entries(frontmatter)) {
    if (
      v !== undefined &&
      !['name', 'description', 'license', 'compatibility', 'allowed-tools', 'metadata'].includes(k)
    ) {
      ordered[k] = v;
    }
  }

  const dumped = yamlDump(ordered, {
    lineWidth: 100,
    noRefs: true,
  }).trimEnd();

  const cleanBody = body.replace(/^\n+/, '');
  return `---\n${dumped}\n---\n\n${cleanBody}`;
}

/**
 * Updates specific frontmatter fields inside an existing SKILL.md without wiping body text.
 */
export function updateSkillFrontmatter(
  skillMd: string,
  patch: Partial<SkillFrontmatter>
): string {
  const parsed = parseSkillMd(skillMd);
  const next: Record<string, unknown> = {
    ...(parsed.frontmatter ?? {}),
    ...patch,
  };
  for (const [k, v] of Object.entries(patch)) {
    if (v === '' || v === undefined) {
      if (k !== 'name' && k !== 'description') {
        delete next[k];
      }
    }
  }
  return serializeSkillMd(next, parsed.body);
}

/**
 * Converts a display string into a spec-compliant skill slug.
 */
export function slugifySkillName(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

/**
 * Categorizes a relative file path inside a skill package.
 */
export function categorizeSkillPath(path: string): SkillFileCategory {
  const clean = normalizeRelativePath(path);
  if (clean.startsWith('scripts/')) return 'scripts';
  if (clean.startsWith('references/')) return 'references';
  if (clean.startsWith('assets/')) return 'assets';
  if (!clean.includes('/')) return 'root';
  return 'other';
}

export function normalizeRelativePath(path: string): string {
  return path
    .replace(/\\/g, '/')
    .replace(/^\.\//, '')
    .replace(/^\/+/, '')
    .trim();
}

export function getUtf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

export interface LocalReference {
  raw: string;
  normalized: string;
  line: number;
  kind: 'markdown-link' | 'path-mention';
}

/**
 * Extracts local file references from Markdown body text (ignoring http/https/mailto/anchors).
 */
export function extractLocalReferences(body: string, bodyStartLine = 1): LocalReference[] {
  const refs: LocalReference[] = [];
  const seen = new Set<string>();
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  let inCodeBlock = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
      inCodeBlock = !inCodeBlock;
      continue;
    }

    // Markdown links: [label](path)
    const linkRe = /!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
    let match: RegExpExecArray | null;
    while ((match = linkRe.exec(line)) !== null) {
      const target = match[1].trim();
      if (
        !target ||
        target.startsWith('http://') ||
        target.startsWith('https://') ||
        target.startsWith('mailto:') ||
        target.startsWith('#') ||
        target.startsWith('data:')
      ) {
        continue;
      }
      const noHash = target.split('#')[0].split('?')[0];
      if (!noHash) continue;
      const norm = normalizeRelativePath(noHash);
      const key = `${i}:${norm}`;
      if (!seen.has(key)) {
        seen.add(key);
        refs.push({
          raw: target,
          normalized: norm,
          line: bodyStartLine + i,
          kind: 'markdown-link',
        });
      }
    }

    // Inline path mentions to scripts/, references/, assets/ (outside or inside prose)
    const pathRe = /(?:^|[\s`"'(])((?:\.\/)?(?:scripts|references|assets)\/[A-Za-z0-9._\-/]+)/g;
    while ((match = pathRe.exec(line)) !== null) {
      const raw = match[1].replace(/[.,;:!?)]+$/, '');
      if (raw.includes('<') || raw.includes('>') || raw.includes('*') || raw.endsWith('/')) continue;
      const norm = normalizeRelativePath(raw);
      const key = `${i}:${norm}`;
      if (!seen.has(key) && !inCodeBlock) {
        seen.add(key);
        refs.push({
          raw,
          normalized: norm,
          line: bodyStartLine + i,
          kind: 'path-mention',
        });
      }
    }
  }

  return refs;
}

export interface DirectoryTreeNode {
  name: string;
  path: string;
  type: 'folder' | 'file';
  category?: SkillFileCategory;
  sizeBytes?: number;
  children: DirectoryTreeNode[];
}

export function buildDirectoryTree(directoryName: string, files: SkillFile[]): DirectoryTreeNode {
  const root: DirectoryTreeNode = {
    name: directoryName || 'untitled-skill',
    path: '',
    type: 'folder',
    children: [],
  };

  for (const file of files) {
    const parts = normalizeRelativePath(file.path).split('/').filter(Boolean);
    let current = root;
    let acc = '';
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      acc = acc ? `${acc}/${part}` : part;
      const isLast = i === parts.length - 1;
      let existing = current.children.find((c) => c.name === part);
      if (!existing) {
        existing = {
          name: part,
          path: acc,
          type: isLast ? 'file' : 'folder',
          category: isLast ? file.category : undefined,
          sizeBytes: isLast ? file.sizeBytes : undefined,
          children: [],
        };
        current.children.push(existing);
      }
      current = existing;
    }
  }

  const sortTree = (node: DirectoryTreeNode) => {
    node.children.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      if (a.name === 'SKILL.md') return -1;
      if (b.name === 'SKILL.md') return 1;
      return a.name.localeCompare(b.name);
    });
    node.children.forEach(sortTree);
  };
  sortTree(root);

  return root;
}
