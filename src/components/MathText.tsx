import katex from 'katex';
import { splitMathSegments } from '../lib/math';

interface MathTextProps {
  text: string;
  className?: string;
}

function renderLatexSafely(expr: string, displayMode: boolean): string | null {
  try {
    return katex.renderToString(expr, {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
      output: 'html',
    });
  } catch {
    return null;
  }
}

export function MathText({ text, className }: MathTextProps) {
  if (!text) return null;

  // Fast path when no math delimiters appear
  if (!text.includes('$') && !text.includes('\\(') && !text.includes('\\[')) {
    return <span className={className}>{text}</span>;
  }

  const segments = splitMathSegments(text);

  return (
    <span className={className}>
      {segments.map((seg, idx) => {
        if (seg.type === 'text') {
          return <span key={idx}>{seg.content}</span>;
        }
        const isDisplay = seg.type === 'display';
        const html = renderLatexSafely(seg.content, isDisplay);
        if (!html) {
          return <code key={idx}>{seg.content}</code>;
        }
        if (isDisplay) {
          return (
            <span
              key={idx}
              className="block my-2 overflow-x-auto max-w-full py-0.5"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        return (
          <span
            key={idx}
            className="align-baseline"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </span>
  );
}
