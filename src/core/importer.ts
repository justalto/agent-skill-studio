import JSZip from 'jszip';
import type { ImportParseResult, SkillFile } from '../types/skill';
import {
  categorizeSkillPath,
  getUtf8ByteLength,
  normalizeRelativePath,
  parseSkillMd,
  slugifySkillName,
} from './skillParser';

const TEXT_EXTENSIONS = new Set([
  'md', 'mdx', 'txt', 'yaml', 'yml', 'json', 'toml', 'ini', 'cfg', 'conf',
  'py', 'js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'sh', 'bash', 'zsh', 'ps1',
  'rb', 'go', 'rs', 'java', 'c', 'cpp', 'h', 'cs', 'php', 'sql', 'csv', 'tsv',
  'html', 'css', 'scss', 'xml', 'svg', 'graphql', 'prisma', 'dockerfile',
  'gitignore', 'env', 'example',
]);

function isLikelyTextFile(path: string): boolean {
  const base = path.split('/').pop()?.toLowerCase() || '';
  if (base === 'dockerfile' || base === 'makefile' || base === 'license' || base === 'readme') {
    return true;
  }
  const ext = base.includes('.') ? base.split('.').pop() || '' : '';
  return TEXT_EXTENSIONS.has(ext);
}

function isUnsafePath(path: string): boolean {
  const norm = path.replace(/\\/g, '/');
  return norm.startsWith('/') || norm.split('/').some((p) => p === '..');
}

function inferDirectoryName(
  fallback: string,
  skillMd: string,
  rawPaths: string[]
): string {
  const parsed = parseSkillMd(skillMd);
  if (parsed.frontmatter?.name && typeof parsed.frontmatter.name === 'string') {
    return parsed.frontmatter.name;
  }
  const firstSegment = rawPaths.find((p) => p.includes('/'))?.split('/')[0];
  if (firstSegment) return slugifySkillName(firstSegment) || 'imported-skill';
  return slugifySkillName(fallback) || 'imported-skill';
}

function stripCommonRootPrefix(paths: string[]): string {
  const nonEmpty = paths.filter(Boolean).filter((p) => !p.startsWith('__MACOSX/'));
  if (nonEmpty.length === 0) return '';
  const allHaveSlash = nonEmpty.every((p) => p.includes('/'));
  if (!allHaveSlash) return '';
  const firstRoot = nonEmpty[0].split('/')[0];
  if (nonEmpty.every((p) => p.startsWith(`${firstRoot}/`))) {
    return `${firstRoot}/`;
  }
  return '';
}

export function parsePastedMarkdown(markdown: string, suggestedName = ''): ImportParseResult {
  const normalized = markdown.replace(/\r\n/g, '\n');
  const warnings: string[] = [];
  const errors: string[] = [];

  if (!normalized.trim()) {
    errors.push('Pasted Markdown is empty.');
    return {
      directoryName: 'imported-skill',
      skillMd: '',
      files: [],
      warnings,
      errors,
      discoveredPaths: [],
    };
  }

  const parsed = parseSkillMd(normalized);
  if (!parsed.hasFrontmatter) {
    warnings.push('No YAML frontmatter detected. Open the Validator after import to add required name and description fields.');
  } else if (parsed.yamlError) {
    warnings.push(`YAML frontmatter issue: ${parsed.yamlError.message}`);
  }

  const directoryName = inferDirectoryName(suggestedName || 'imported-skill', normalized, []);
  return {
    directoryName,
    skillMd: normalized,
    files: [],
    warnings,
    errors,
    discoveredPaths: ['SKILL.md'],
  };
}

export async function parseSingleMarkdownFile(file: File): Promise<ImportParseResult> {
  const text = await file.text();
  const baseName = file.name.replace(/\.(md|mdx|txt)$/i, '');
  const result = parsePastedMarkdown(text, baseName === 'SKILL' ? 'imported-skill' : baseName);
  if (file.name !== 'SKILL.md') {
    result.warnings.push(`Uploaded file was named "${file.name}". It has been loaded as SKILL.md.`);
  }
  return result;
}

export async function parseZipSkillArchive(file: File): Promise<ImportParseResult> {
  const warnings: string[] = [];
  const errors: string[] = [];
  const files: SkillFile[] = [];
  const discoveredPaths: string[] = [];

  let zip: JSZip;
  try {
    const buffer = await file.arrayBuffer();
    zip = await JSZip.loadAsync(buffer);
  } catch {
    return {
      directoryName: slugifySkillName(file.name.replace(/\.zip$/i, '')) || 'imported-skill',
      skillMd: '',
      files: [],
      warnings: [],
      errors: ['Could not read ZIP archive. The file may be corrupted or not a valid .zip archive.'],
      discoveredPaths: [],
    };
  }

  const entryPaths: string[] = [];
  zip.forEach((relativePath, entry) => {
    if (entry.dir) return;
    if (relativePath.startsWith('__MACOSX/') || relativePath.endsWith('/.DS_Store') || relativePath === '.DS_Store') {
      warnings.push(`Skipped OS metadata entry: ${relativePath}`);
      return;
    }
    if (isUnsafePath(relativePath)) {
      warnings.push(`Blocked unsafe archive path containing traversal or absolute root: ${relativePath}`);
      return;
    }
    entryPaths.push(relativePath);
  });

  if (entryPaths.length === 0) {
    errors.push('The ZIP archive contains no readable files.');
    return {
      directoryName: slugifySkillName(file.name.replace(/\.zip$/i, '')) || 'imported-skill',
      skillMd: '',
      files: [],
      warnings,
      errors,
      discoveredPaths: [],
    };
  }

  const commonPrefix = stripCommonRootPrefix(entryPaths);
  let skillMd = '';
  let rootFolderHint = commonPrefix ? commonPrefix.slice(0, -1) : file.name.replace(/\.zip$/i, '');

  for (const rawPath of entryPaths) {
    const rel = normalizeRelativePath(commonPrefix ? rawPath.slice(commonPrefix.length) : rawPath);
    if (!rel) continue;
    discoveredPaths.push(rel);
    const entry = zip.file(rawPath);
    if (!entry) continue;

    if (rel === 'SKILL.md') {
      skillMd = (await entry.async('string')).replace(/\r\n/g, '\n');
      continue;
    }

    if (isLikelyTextFile(rel)) {
      const text = (await entry.async('string')).replace(/\r\n/g, '\n');
      files.push({
        path: rel,
        content: text,
        category: categorizeSkillPath(rel),
        isBinary: false,
        sizeBytes: getUtf8ByteLength(text),
      });
    } else {
      const bytes = await entry.async('uint8array');
      warnings.push(`Preserved binary/unsupported file without text preview: ${rel} (${bytes.byteLength} bytes).`);
      files.push({
        path: rel,
        content: `[Binary or unsupported file preserved during import — ${bytes.byteLength} bytes]`,
        category: categorizeSkillPath(rel),
        isBinary: true,
        sizeBytes: bytes.byteLength,
      });
    }
  }

  if (!skillMd) {
    const nestedSkill = files.find((f) => f.path.toLowerCase().endsWith('/skill.md'));
    if (nestedSkill) {
      errors.push(`Found "${nestedSkill.path}" instead of a root-level SKILL.md. Check archive nesting.`);
    } else {
      errors.push('Archive is missing the required root SKILL.md file.');
    }
  }

  const directoryName = inferDirectoryName(rootFolderHint, skillMd, entryPaths);
  return {
    directoryName,
    skillMd,
    files,
    warnings,
    errors,
    discoveredPaths,
  };
}

export async function parseFolderFileList(fileList: FileList): Promise<ImportParseResult> {
  const warnings: string[] = [];
  const errors: string[] = [];
  const files: SkillFile[] = [];
  const discoveredPaths: string[] = [];

  const items = Array.from(fileList);
  if (items.length === 0) {
    errors.push('No files selected from folder.');
    return {
      directoryName: 'imported-skill',
      skillMd: '',
      files: [],
      warnings,
      errors,
      discoveredPaths: [],
    };
  }

  const rawPaths = items.map((f) => {
    const withRel = (f as File & { webkitRelativePath?: string }).webkitRelativePath;
    return (withRel || f.name).replace(/\\/g, '/');
  });

  const validPaths = rawPaths.filter((p) => !p.endsWith('/.DS_Store') && p !== '.DS_Store');
  const commonPrefix = stripCommonRootPrefix(validPaths);
  let skillMd = '';
  let rootHint = commonPrefix ? commonPrefix.slice(0, -1) : 'imported-skill';

  for (let i = 0; i < items.length; i++) {
    const f = items[i];
    const raw = rawPaths[i];
    if (raw.endsWith('/.DS_Store') || raw === '.DS_Store') {
      warnings.push(`Skipped OS metadata file: ${raw}`);
      continue;
    }
    if (isUnsafePath(raw)) {
      warnings.push(`Skipped unsafe relative path: ${raw}`);
      continue;
    }
    const rel = normalizeRelativePath(commonPrefix ? raw.slice(commonPrefix.length) : raw);
    if (!rel) continue;
    discoveredPaths.push(rel);

    if (rel === 'SKILL.md') {
      skillMd = (await f.text()).replace(/\r\n/g, '\n');
      continue;
    }

    if (isLikelyTextFile(rel)) {
      const content = (await f.text()).replace(/\r\n/g, '\n');
      files.push({
        path: rel,
        content,
        category: categorizeSkillPath(rel),
        isBinary: false,
        sizeBytes: f.size || getUtf8ByteLength(content),
        mimeType: f.type || undefined,
      });
    } else {
      warnings.push(`Preserved binary/unsupported file without text preview: ${rel} (${f.size} bytes).`);
      files.push({
        path: rel,
        content: `[Binary or unsupported file preserved during import — ${f.size} bytes]`,
        category: categorizeSkillPath(rel),
        isBinary: true,
        sizeBytes: f.size,
        mimeType: f.type || undefined,
      });
    }
  }

  if (!skillMd) {
    errors.push('Selected folder is missing the required root SKILL.md file.');
  }

  const directoryName = inferDirectoryName(rootHint, skillMd, rawPaths);
  return {
    directoryName,
    skillMd,
    files,
    warnings,
    errors,
    discoveredPaths,
  };
}
