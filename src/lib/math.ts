export interface MathSegment {
  type: 'text' | 'inline' | 'display';
  content: string;
}

/**
 * Safely splits mixed Ukrainian prose and LaTeX math delimiters ($$...$$, $...$, \(...\), \[...\]).
 * Unmatched or malformed delimiters fall back to plain text without throwing.
 */
export function splitMathSegments(input: string): MathSegment[] {
  if (!input) return [];
  const segments: MathSegment[] = [];
  let i = 0;
  let textStart = 0;

  const pushText = (end: number) => {
    if (end > textStart) {
      segments.push({ type: 'text', content: input.slice(textStart, end) });
    }
  };

  while (i < input.length) {
    // Escaped dollar \$ -> treat as literal text
    if (input[i] === '\\' && input[i + 1] === '$') {
      i += 2;
      continue;
    }

    // \[ ... \] display math
    if (input[i] === '\\' && input[i + 1] === '[') {
      const closeIdx = input.indexOf('\\]', i + 2);
      if (closeIdx !== -1 && closeIdx > i + 2) {
        pushText(i);
        segments.push({
          type: 'display',
          content: input.slice(i + 2, closeIdx).trim(),
        });
        i = closeIdx + 2;
        textStart = i;
        continue;
      }
    }

    // \( ... \) inline math
    if (input[i] === '\\' && input[i + 1] === '(') {
      const closeIdx = input.indexOf('\\)', i + 2);
      if (closeIdx !== -1 && closeIdx > i + 2) {
        pushText(i);
        segments.push({
          type: 'inline',
          content: input.slice(i + 2, closeIdx).trim(),
        });
        i = closeIdx + 2;
        textStart = i;
        continue;
      }
    }

    // $$ ... $$ display math
    if (input[i] === '$' && input[i + 1] === '$') {
      const closeIdx = input.indexOf('$$', i + 2);
      if (closeIdx !== -1 && closeIdx > i + 2) {
        pushText(i);
        segments.push({
          type: 'display',
          content: input.slice(i + 2, closeIdx).trim(),
        });
        i = closeIdx + 2;
        textStart = i;
        continue;
      }
    }

    // $ ... $ inline math
    if (input[i] === '$') {
      let closeIdx = -1;
      let j = i + 1;
      while (j < input.length) {
        if (input[j] === '\\' && j + 1 < input.length) {
          j += 2;
          continue;
        }
        if (input[j] === '\n') break;
        if (input[j] === '$') {
          closeIdx = j;
          break;
        }
        j += 1;
      }

      if (closeIdx !== -1 && closeIdx > i + 1) {
        const inner = input.slice(i + 1, closeIdx);
        // Avoid accidental currency matches like "$50 ... $100" when inner starts/ends with space
        if (!inner.startsWith(' ') && !inner.endsWith(' ')) {
          pushText(i);
          segments.push({ type: 'inline', content: inner });
          i = closeIdx + 1;
          textStart = i;
          continue;
        }
      }
    }

    i += 1;
  }

  pushText(input.length);
  return segments;
}

/**
 * Checks that all $...$ delimiters in a string are properly closed and balanced.
 */
export function hasBalancedMathDelimiters(input: string): boolean {
  let i = 0;
  let inInline = false;
  let inDisplay = false;

  while (i < input.length) {
    if (input[i] === '\\' && input[i + 1] === '$') {
      i += 2;
      continue;
    }
    if (input[i] === '$' && input[i + 1] === '$' && !inInline) {
      inDisplay = !inDisplay;
      i += 2;
      continue;
    }
    if (input[i] === '$' && !inDisplay) {
      inInline = !inInline;
      i += 1;
      continue;
    }
    i += 1;
  }

  return !inInline && !inDisplay;
}
