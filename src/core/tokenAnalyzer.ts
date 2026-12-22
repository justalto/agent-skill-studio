import type { SectionTokenBreakdown, SkillProject, TokenAnalysisResult } from '../types/skill';
import { getUtf8ByteLength, parseSkillMd } from './skillParser';

const CONTEXT_WINDOWS = [
  { windowLabel: '32K context', windowSize: 32_000 },
  { windowLabel: '128K context', windowSize: 128_000 },
  { windowLabel: '200K context', windowSize: 200_000 },
];

export const TOKEN_METHODOLOGY =
  'Estimated client-side using a blended heuristic (~4 characters per token, cross-checked with word/punctuation boundaries). Actual token counts vary by model tokenizer (cl100k_base, o200k_base, Claude, Gemini).';

/**
 * Estimates tokens for plain text/markdown without external network APIs.
 */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  const chars = text.length;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const symbolBoost = (text.match(/[{}[\]():;,./\\|`~=*#<>-]/g) || []).length * 0.25;
  const byChars = chars / 4;
  const byWords = words * 1.3 + symbolBoost;
  return Math.max(1, Math.round(byChars * 0.65 + byWords * 0.35));
}

function countWords(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

export function analyzeSkillTokens(
  project: Pick<SkillProject, 'skillMd' | 'files'>
): TokenAnalysisResult {
  const skillMd = project.skillMd || '';
  const parsed = parseSkillMd(skillMd);

  const frontmatterText = parsed.hasFrontmatter ? `---\n${parsed.frontmatterRaw}\n---` : '';
  const frontmatterTokens = estimateTokens(frontmatterText);
  const bodyTokens = estimateTokens(parsed.body);

  const discoveryText = parsed.frontmatter
    ? `${parsed.frontmatter.name || ''}: ${parsed.frontmatter.description || ''}`
    : '';
  const discoveryTokens = estimateTokens(discoveryText);

  // Split body by level-1/2 headings for section distribution
  const rawSections: Array<{ name: string; content: string }> = [];
  if (frontmatterText) {
    rawSections.push({ name: 'YAML Frontmatter', content: frontmatterText });
  }

  const lines = parsed.body.replace(/\r\n/g, '\n').split('\n');
  let currentHeading = 'Introduction';
  let buffer: string[] = [];
  let inCodeFence = false;

  const flushSection = () => {
    const content = buffer.join('\n').trim();
    if (content) {
      rawSections.push({ name: currentHeading, content });
    }
    buffer = [];
  };

  for (const line of lines) {
    if (line.trim().startsWith('```') || line.trim().startsWith('~~~')) {
      inCodeFence = !inCodeFence;
    }
    const headingMatch = !inCodeFence ? /^(#{1,2})\s+(.+?)\s*$/.exec(line) : null;
    if (headingMatch) {
      flushSection();
      currentHeading = headingMatch[2].slice(0, 42);
    } else {
      buffer.push(line);
    }
  }
  flushSection();

  // Additional resource files
  let resourceTokens = 0;
  let resourceBytes = 0;
  const resourceSections: Array<{ name: string; content: string }> = [];

  for (const file of project.files) {
    if (file.path === 'SKILL.md') continue;
    resourceBytes += file.sizeBytes || getUtf8ByteLength(file.content);
    if (!file.isBinary && file.content) {
      const toks = estimateTokens(file.content);
      resourceTokens += toks;
      resourceSections.push({ name: file.path, content: file.content });
    }
  }

  const markdownSizeBytes = getUtf8ByteLength(skillMd);
  const totalPackageBytes = markdownSizeBytes + resourceBytes;
  const activationTokens = frontmatterTokens + bodyTokens;
  const totalTokens = activationTokens + resourceTokens;

  const sectionEntries: SectionTokenBreakdown[] = [...rawSections, ...resourceSections]
    .map((s) => {
      const tokens = estimateTokens(s.content);
      return {
        name: s.name,
        tokens,
        characters: s.content.length,
        words: countWords(s.content),
        sharePercent: totalTokens > 0 ? Math.round((tokens / totalTokens) * 1000) / 10 : 0,
      };
    })
    .sort((a, b) => b.tokens - a.tokens);

  const recommendedMaxActivation = 5000;

  return {
    totalTokens,
    frontmatterTokens,
    bodyTokens,
    resourceTokens,
    characters: skillMd.length,
    words: countWords(skillMd),
    lines: skillMd ? skillMd.replace(/\r\n/g, '\n').split('\n').length : 0,
    markdownSizeBytes,
    totalPackageBytes,
    sections: sectionEntries,
    contextUsage: CONTEXT_WINDOWS.map((w) => ({
      ...w,
      percent: Math.round((activationTokens / w.windowSize) * 10000) / 100,
    })),
    progressiveDisclosure: {
      discoveryTokens,
      activationTokens,
      recommendedMaxActivation,
      withinBudget: activationTokens <= recommendedMaxActivation,
    },
    methodology: TOKEN_METHODOLOGY,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
