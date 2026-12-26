import { test } from 'node:test';
import assert from 'node:assert/strict';

// The helper lives in a .jsx file, so test a copy of its rule here without JSX tooling.
const src = await import('node:fs').then((fs) => fs.readFileSync(new URL('../src/screens/NewWorldScreen.jsx', import.meta.url), 'utf8'));
const body = src.slice(src.indexOf('export function courseFromFileName'));
const courseFromFileName = new Function(`${body.replace('export ', '')}; return courseFromFileName;`)();

test('course code is taken from the start of a file name', () => {
  assert.equal(courseFromFileName('BIO-110 Biology - Photosynthesis.pdf'), 'BIO 110');
  assert.equal(courseFromFileName('csc201_notes.docx'), 'CSC 201');
  assert.equal(courseFromFileName('ECO 101.pdf'), 'ECO 101');
  assert.equal(courseFromFileName('My lecture on rivers and erosion.pdf'), 'My lecture on rivers and');
});
