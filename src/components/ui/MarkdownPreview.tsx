import { useMemo } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { cn } from '../../lib/utils';

marked.setOptions({
  breaks: false,
  gfm: true,
});

export function MarkdownPreview({
  markdown,
  className,
}: {
  markdown: string;
  className?: string;
}) {
  const safeHtml = useMemo(() => {
    const raw = marked.parse(markdown || '', { async: false }) as string;
    return DOMPurify.sanitize(raw, {
      FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form'],
      FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover'],
    });
  }, [markdown]);

  return (
    <div
      className={cn('md-preview', className)}
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  );
}
