import path from 'node:path';
import mammoth from 'mammoth';
import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';
import { HttpError } from './errors.js';

export const SUPPORTED_EXTENSIONS = ['.txt', '.md', '.docx'];

// Only the formatting the editor itself can produce is allowed to be stored.
export function cleanHtml(html) {
  return sanitizeHtml(html, {
    allowedTags: [
      'p', 'br', 'hr', 'h1', 'h2', 'h3', 'strong', 'em', 'u', 's',
      'ul', 'ol', 'li', 'blockquote', 'code', 'pre', 'a',
    ],
    allowedAttributes: { a: ['href', 'target', 'rel'], ol: ['start'] },
    allowedSchemes: ['http', 'https', 'mailto'],
    transformTags: { b: 'strong', i: 'em', h4: 'h3', h5: 'h3', h6: 'h3' },
  });
}

function textToHtml(text) {
  const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return text
    .split(/\n\s*\n/)
    .filter((block) => block.trim())
    .map((block) => `<p>${escape(block.trim()).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

export async function fileToDocument(file) {
  // Multer reads filenames as latin1; recover non-ASCII names.
  const filename = Buffer.from(file.originalname, 'latin1').toString('utf8');
  const ext = path.extname(filename).toLowerCase();
  if (!SUPPORTED_EXTENSIONS.includes(ext)) {
    throw new HttpError(415, `Unsupported file type. Use ${SUPPORTED_EXTENSIONS.join(', ')}.`);
  }

  let html;
  if (ext === '.docx') {
    try {
      ({ value: html } = await mammoth.convertToHtml({ buffer: file.buffer }, { styleMap: ['u => u'] }));
    } catch {
      throw new HttpError(400, 'That .docx file could not be read. It may be damaged.');
    }
  } else {
    if (file.buffer.includes(0)) throw new HttpError(400, 'That file does not look like text.');
    const text = file.buffer.toString('utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
    html = ext === '.md' ? marked.parse(text) : textToHtml(text);
  }

  const title = path.basename(filename, path.extname(filename)).trim().slice(0, 200);
  return { title: title || 'Imported document', content: cleanHtml(html) };
}
