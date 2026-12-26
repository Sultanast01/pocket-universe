// Turns an uploaded file into plain text, entirely in the browser.
// The file itself never leaves the student's device: only the extracted text
// is sent to build a world, exactly like pasting.
//
// Each reader library is loaded only when needed (dynamic `import()`), so the
// game stays fast for people who never upload anything.

export const ACCEPT = '.pdf,.docx,.pptx,.txt,.md';
export const MAX_FILE_MB = 15;

function tidy(text) {
  return text.replace(/\u0000/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

async function readPdf(buffer) {
  const pdfjs = await import('pdfjs-dist');
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl; // the heavy parsing runs off the main thread
  const doc = await pdfjs.getDocument({ data: buffer, isEvalSupported: false }).promise;
  const pages = [];
  for (let n = 1; n <= Math.min(doc.numPages, 80); n++) {
    const content = await (await doc.getPage(n)).getTextContent();
    // Each item is a piece of text; hasEOL marks the end of a line.
    pages.push(content.items.map((it) => it.str + (it.hasEOL ? '\n' : ' ')).join(''));
  }
  return pages.join('\n\n');
}

async function readDocx(buffer) {
  const mammoth = (await import('mammoth/mammoth.browser')).default;
  const { value } = await mammoth.extractRawText({ arrayBuffer: buffer });
  return value;
}

async function readPptx(buffer) {
  // A .pptx is a zip of XML files: one per slide. Slide text sits in <a:t> tags.
  const JSZip = (await import('jszip')).default;
  const zip = await JSZip.loadAsync(buffer);
  const slides = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));
  const out = [];
  for (const name of slides) {
    const xml = new DOMParser().parseFromString(await zip.file(name).async('string'), 'application/xml');
    const paragraphs = [...xml.getElementsByTagName('a:p')]
      .map((p) => [...p.getElementsByTagName('a:t')].map((t) => t.textContent).join(''))
      .filter(Boolean);
    if (paragraphs.length) out.push(paragraphs.join('\n'));
  }
  return out.join('\n\n');
}

export async function readNotesFile(file) {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (file.size > MAX_FILE_MB * 1024 * 1024) throw new Error(`That file is over ${MAX_FILE_MB} MB. Try a smaller part of your notes.`);
  if (!['pdf', 'docx', 'pptx', 'txt', 'md'].includes(ext)) {
    throw new Error(ext === 'doc' || ext === 'ppt'
      ? 'Old .doc/.ppt files aren’t supported. Save it as .docx or .pptx first.'
      : 'Pip can read PDF, Word (.docx), PowerPoint (.pptx) or text files.');
  }

  let text;
  try {
    if (ext === 'txt' || ext === 'md') text = await file.text();
    else {
      const buffer = await file.arrayBuffer();
      text = ext === 'pdf' ? await readPdf(buffer) : ext === 'docx' ? await readDocx(buffer) : await readPptx(buffer);
    }
  } catch {
    throw new Error('Pip couldn’t open that file. It may be damaged or password-protected.');
  }

  text = tidy(text);
  if (text.length < 80) {
    throw new Error(ext === 'pdf'
      ? 'This PDF has almost no text Pip can read. It may be scanned pictures of pages. Try copying the text instead.'
      : 'Pip found almost no text in that file.');
  }
  return text;
}
