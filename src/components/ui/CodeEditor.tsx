import { useMemo, useRef, useEffect } from 'react';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function highlightSkillLine(line: string, inFrontmatter: boolean, isDelim: boolean, inCodeFence: boolean): string {
  const esc = escapeHtml(line);
  if (isDelim) {
    return `<span style="color:var(--tok-delim);font-weight:600">${esc}</span>`;
  }
  if (inFrontmatter) {
    if (/^\s*#/.test(line)) {
      return `<span style="color:var(--tok-comment)">${esc}</span>`;
    }
    const kv = /^(\s*)([A-Za-z0-9_-]+)(\s*:\s*)(.*)$/.exec(line);
    if (kv) {
      const [, indent, key, sep, val] = kv;
      return `${escapeHtml(indent)}<span style="color:var(--tok-key)">${escapeHtml(key)}</span><span style="color:var(--tok-punct)">${escapeHtml(sep)}</span><span style="color:var(--tok-str)">${escapeHtml(val)}</span>`;
    }
    return `<span style="color:var(--tok-str)">${esc}</span>`;
  }
  if (line.trim().startsWith('```') || line.trim().startsWith('~~~')) {
    return `<span style="color:var(--tok-delim)">${esc}</span>`;
  }
  if (inCodeFence) {
    return `<span style="color:var(--tok-code)">${esc}</span>`;
  }
  if (/^#{1,6}\s/.test(line)) {
    return `<span style="color:var(--tok-heading);font-weight:600">${esc}</span>`;
  }
  // Inline code, links, bold
  return esc
    .replace(/(`[^`]+`)/g, '<span style="color:var(--tok-code)">$1</span>')
    .replace(/(\[[^\]]+\]\([^)]+\))/g, '<span style="color:var(--tok-link)">$1</span>')
    .replace(/(\*\*[^*]+\*\*)/g, '<span style="font-weight:600;color:var(--tok-heading)">$1</span>');
}

export function highlightSkillDocument(code: string): string {
  const lines = code.replace(/\r\n/g, '\n').split('\n');
  let delimCount = 0;
  let inFrontmatter = false;
  let inCodeFence = false;

  const rendered = lines.map((line, idx) => {
    const isFirstDelim = idx === 0 && line.trim() === '---';
    const isClosingDelim = inFrontmatter && delimCount === 1 && (line.trim() === '---' || line.trim() === '...');
    if (isFirstDelim) {
      delimCount = 1;
      inFrontmatter = true;
      return highlightSkillLine(line, false, true, false);
    }
    if (isClosingDelim) {
      delimCount = 2;
      inFrontmatter = false;
      return highlightSkillLine(line, false, true, false);
    }
    if (!inFrontmatter && (line.trim().startsWith('```') || line.trim().startsWith('~~~'))) {
      const html = highlightSkillLine(line, false, false, inCodeFence);
      inCodeFence = !inCodeFence;
      return html;
    }
    return highlightSkillLine(line, inFrontmatter, false, inCodeFence);
  });

  return rendered.join('\n') + (code.endsWith('\n') ? ' ' : '');
}

export function CodeEditor({
  value,
  onChange,
  highlightLine,
  readOnly = false,
  ariaLabel = 'SKILL.md editor',
  placeholder,
}: {
  value: string;
  onChange: (next: string) => void;
  highlightLine?: number | null;
  readOnly?: boolean;
  ariaLabel?: string;
  placeholder?: string;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  const lineCount = useMemo(
    () => Math.max(1, value.replace(/\r\n/g, '\n').split('\n').length),
    [value]
  );

  const highlighted = useMemo(() => highlightSkillDocument(value), [value]);

  const handleScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (preRef.current) {
      preRef.current.scrollTop = ta.scrollTop;
      preRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const valueRef = useRef(value);
  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => {
    if (!highlightLine || !textareaRef.current) return;
    const lineHeight = 13 * 1.65;
    const targetTop = Math.max(0, (highlightLine - 4) * lineHeight);
    textareaRef.current.scrollTo({ top: targetTop, behavior: 'smooth' });
    const lines = valueRef.current.split('\n');
    let offset = 0;
    for (let i = 0; i < Math.min(highlightLine - 1, lines.length); i++) {
      offset += lines[i].length + 1;
    }
    textareaRef.current.focus({ preventScroll: true });
    textareaRef.current.setSelectionRange(offset, offset + (lines[highlightLine - 1]?.length ?? 0));
  }, [highlightLine]);

  return (
    <div className="relative flex h-full w-full overflow-hidden bg-canvas font-mono text-[13px]">
      {/* Line numbers gutter */}
      <div
        ref={gutterRef}
        aria-hidden="true"
        className="w-12 shrink-0 select-none overflow-hidden border-r border-border-subtle bg-surface/60 py-4 pr-2.5 text-right text-[11.5px] leading-[21.45px] text-fg-muted"
      >
        {Array.from({ length: lineCount }, (_, idx) => {
          const lineNo = idx + 1;
          const active = highlightLine === lineNo;
          return (
            <div
              key={lineNo}
              className={active ? 'text-accent font-semibold bg-accent-subtle -mr-2.5 pr-2.5 rounded-l' : ''}
            >
              {lineNo}
            </div>
          );
        })}
      </div>

      {/* Layered highlight pre + editable textarea */}
      <div className="relative flex-1 overflow-hidden">
        <pre
          ref={preRef}
          aria-hidden="true"
          className="editor-layer pointer-events-none absolute inset-0 m-0 overflow-hidden p-4 text-fg"
          dangerouslySetInnerHTML={{ __html: highlighted }}
        />
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          readOnly={readOnly}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          aria-label={ariaLabel}
          placeholder={placeholder}
          className="editor-layer absolute inset-0 h-full w-full resize-none overflow-auto border-0 bg-transparent p-4 text-transparent caret-fg focus:outline-none selection:bg-accent/25"
        />
      </div>
    </div>
  );
}
