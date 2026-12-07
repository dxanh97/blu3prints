export interface Run {
  text: string;
  bold: boolean;
  italic: boolean;
}

export function parseNote(src = ''): Run[] {
  const runs: Run[] = [];
  let bold = false;
  let italic = false;
  let text = '';
  const flush = () => {
    if (text) runs.push({ text, bold, italic });
    text = '';
  };
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '\\' && (src[i + 1] === '*' || src[i + 1] === '\\')) {
      text += src[++i];
    } else if (c === '*' && src[i + 1] === '*') {
      flush();
      bold = !bold;
      i++;
    } else if (c === '*') {
      flush();
      italic = !italic;
    } else {
      text += c;
    }
  }
  flush();
  return runs;
}

const escapeText = (s: string) => s.replace(/[\\*]/g, '\\$&');

function writeRuns(runs: Run[]): string {
  let out = '';
  let bold = false;
  let italic = false;
  const setStyle = (b: boolean, i: boolean) => {
    if (italic && !i) out += '*';
    if (bold !== b) out += '**';
    if (!italic && i) out += '*';
    bold = b;
    italic = i;
  };
  for (const run of runs) {
    run.text.split('\n').forEach((line, n) => {
      if (n > 0) {
        setStyle(false, false);
        out += '\n';
      }
      if (!line) return;
      setStyle(run.bold, run.italic);
      out += escapeText(line);
    });
  }
  setStyle(false, false);
  return out;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function noteToHtml(src: string): string {
  const html = parseNote(src)
    .map(({ text, bold, italic }) => {
      let h = escapeHtml(text).replace(/\n/g, '<br>');
      if (italic) h = `<i>${h}</i>`;
      if (bold) h = `<b>${h}</b>`;
      return h;
    })
    .join('');
  return /<br>(<\/[bi]>)*$/.test(html) ? html + '<br>' : html;
}

const BLOCKS = new Set(['DIV', 'P', 'LI']);

export function htmlToNote(root: HTMLElement): string {
  const runs: Run[] = [];
  const push = (text: string, bold: boolean, italic: boolean) => runs.push({ text, bold, italic });
  const endsWithBreak = () => {
    const last = runs[runs.length - 1];
    return !last || last.text.endsWith('\n');
  };
  const walk = (node: Node, bold: boolean, italic: boolean) => {
    node.childNodes.forEach((child, index) => {
      if (child.nodeType === Node.TEXT_NODE) {
        push((child as Text).data.replace(/ /g, ' '), bold, italic);
        return;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) return;
      const el = child as HTMLElement;
      const tag = el.tagName;
      if (tag === 'BR') {
        const last = index === node.childNodes.length - 1;
        if (!last || node.childNodes.length === 1) push('\n', bold, italic);
        return;
      }
      const style = el.style;
      const b =
        bold ||
        tag === 'B' ||
        tag === 'STRONG' ||
        style.fontWeight === 'bold' ||
        Number(style.fontWeight) >= 600;
      const it = italic || tag === 'I' || tag === 'EM' || style.fontStyle === 'italic';
      const block = BLOCKS.has(tag);
      if (block && !endsWithBreak()) push('\n', false, false);
      walk(el, b, it);
      if (block && !endsWithBreak()) push('\n', false, false);
    });
  };
  walk(root, false, false);
  return writeRuns(runs).replace(/\n$/, '');
}

export const noteIsBlank = (src?: string) => !parseNote(src).some((r) => r.text.trim());
