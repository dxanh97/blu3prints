// Notes are stored as plain text with markdown-style markers: **bold**, *italic*, \* for a literal asterisk.
// Plain-text notes from older saves read the same, and exports stay readable.

// Text → runs of { text, bold, italic }. Each marker toggles its style, so the parser never fails.
export function parseNote(src = '') {
  const runs = [];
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

const escapeText = (s) => s.replace(/[\\*]/g, '\\$&');

// Runs → stored text. Markers only go where the style changes; since each marker toggles, their order doesn't matter.
// Styles close at each line break and reopen on the next line, so every line reads on its own in an export.
function writeRuns(runs) {
  let out = '';
  let bold = false;
  let italic = false;
  const setStyle = (b, i) => {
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

const escapeHtml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Stored text → HTML for the editor (<b>, <i>, <br>)
export function noteToHtml(src) {
  const html = parseNote(src)
    .map(({ text, bold, italic }) => {
      let h = escapeHtml(text).replace(/\n/g, '<br>');
      if (italic) h = `<i>${h}</i>`;
      if (bold) h = `<b>${h}</b>`;
      return h;
    })
    .join('');
  // A trailing line break only shows in contenteditable with a second <br> after it
  return /<br>(<\/[bi]>)*$/.test(html) ? html + '<br>' : html;
}

const BLOCKS = new Set(['DIV', 'P', 'LI']);

// Editor DOM → stored text. Reads <b>/<strong>/<i>/<em> and inline font styles; any other markup keeps its text only.
export function htmlToNote(root) {
  const runs = [];
  const push = (text, bold, italic) => runs.push({ text, bold, italic });
  const endsWithBreak = () => {
    const last = runs[runs.length - 1];
    return !last || last.text.endsWith('\n');
  };
  const walk = (node, bold, italic) => {
    node.childNodes.forEach((child, index) => {
      if (child.nodeType === Node.TEXT_NODE) {
        push(child.data.replace(/ /g, ' '), bold, italic);
        return;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) return;
      const tag = child.tagName;
      if (tag === 'BR') {
        // The last <br> of a block is only a placeholder, unless it's the block's only content
        const last = index === node.childNodes.length - 1;
        if (!last || node.childNodes.length === 1) push('\n', bold, italic);
        return;
      }
      const style = child.style;
      const b =
        bold ||
        tag === 'B' ||
        tag === 'STRONG' ||
        style.fontWeight === 'bold' ||
        Number(style.fontWeight) >= 600;
      const it = italic || tag === 'I' || tag === 'EM' || style.fontStyle === 'italic';
      const block = BLOCKS.has(tag);
      if (block && !endsWithBreak()) push('\n', false, false);
      walk(child, b, it);
      if (block && !endsWithBreak()) push('\n', false, false);
    });
  };
  walk(root, false, false);
  return writeRuns(runs).replace(/\n$/, '');
}

// True when a note has no visible text (only markers or whitespace)
export const noteIsBlank = (src) => !parseNote(src).some((r) => r.text.trim());
