import { Fragment, useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

export interface KaTeXTextProps {
  text: string;
  className?: string;
}

type TextSegment =
  | { kind: 'text'; value: string }
  | { kind: 'math'; expr: string; displayMode: boolean };

const MATH_TOKEN_RE = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;

function splitMathSegments(input: string): TextSegment[] {
  if (!input) return [];

  const segments: TextSegment[] = [];
  let lastIndex = 0;

  for (const match of input.matchAll(MATH_TOKEN_RE)) {
    const token = match[0];
    const start = match.index ?? 0;

    if (start > lastIndex) {
      segments.push({ kind: 'text', value: input.slice(lastIndex, start) });
    }

    const isDisplay = token.startsWith('$$') && token.endsWith('$$');
    const expr = isDisplay ? token.slice(2, -2).trim() : token.slice(1, -1).trim();

    if (expr.length > 0) {
      segments.push({ kind: 'math', expr, displayMode: isDisplay });
    } else {
      segments.push({ kind: 'text', value: token });
    }

    lastIndex = start + token.length;
  }

  if (lastIndex < input.length) {
    segments.push({ kind: 'text', value: input.slice(lastIndex) });
  }

  return segments;
}

function renderKatexSafe(expr: string, displayMode: boolean): string | null {
  try {
    return katex.renderToString(expr, {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
    });
  } catch {
    return null;
  }
}

/**
 * Safely renders prose mixed with `$$...$$` display math and `$...$` inline math
 * using local KaTeX assets. Prose remains escaped as React text nodes (no XSS).
 */
export function KaTeXText({ text, className }: KaTeXTextProps) {
  const renderedSegments = useMemo(() => {
    return splitMathSegments(text).map((segment) => {
      if (segment.kind === 'text') {
        return { kind: 'text' as const, value: segment.value };
      }
      const html = renderKatexSafe(segment.expr, segment.displayMode);
      if (!html) {
        return { kind: 'text' as const, value: segment.expr };
      }
      return {
        kind: 'html' as const,
        html,
        displayMode: segment.displayMode,
      };
    });
  }, [text]);

  return (
    <span className={className}>
      {renderedSegments.map((segment, index) => {
        if (segment.kind === 'text') {
          return <Fragment key={index}>{segment.value}</Fragment>;
        }
        return (
          <span
            key={index}
            className={segment.displayMode ? 'my-1 block overflow-x-auto' : 'inline-block align-baseline'}
            dangerouslySetInnerHTML={{ __html: segment.html }}
          />
        );
      })}
    </span>
  );
}
