import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { build } from 'esbuild';
import { cardSpecification, exampleCard } from '../catalog.js';
import { cardSchema, isReadOnlyCard } from '../core.js';

const design = new URL('../design/', import.meta.url);
const text = path => readFile(new URL(path, design), 'utf8');
const { components } = JSON.parse(await text('catalog.json'));
const groups = JSON.parse(await text('examples.json'));
const all = groups.flatMap(group => group.items);
const { catalog } = cardSpecification();
assert.deepEqual(all.map(item => item.kind).sort(), catalog.map(item => item.kind).sort(), 'Every registered kind needs one trial');
const images = new Map();
for (const item of all) {
  const entry = components.find(e => e.kind === item.kind);
  const { modes } = catalog.find(e => e.kind === item.kind);
  const guide = await text(entry.design);
  const prompts = [...guide.matchAll(/^> (.+)$/gm)].map(match => match[1]);
  assert.equal(prompts.length, modes.length, `Check the prompts in ${entry.design}`);
  const card = { ...exampleCard(item.kind), ...item.data };
  delete item.data;
  for (const [i, mode] of modes.entries()) {
    const { image, title, reading } = entry[mode];
    const value = { ...card, id: `${mode}-${item.kind}` };
    if (mode === 'display' && modes.includes('interactive')) {
      value.mode = 'display';
      delete value.fields; delete value.submitLabel; delete value.receipt;
    }
    assert.equal(isReadOnlyCard(cardSchema.parse(value)), mode === 'display', title);
    const png = await readFile(new URL(image, design));
    images.set(image, 'data:image/png;base64,' + png.toString('base64'));
    item[mode] = { title, image, tip: reading ?? item.tip, prompt: prompts[i], card: value, width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
  }
  delete item.tip;
}

const reactLicense = await readFile(new URL('LICENSE', import.meta.resolve('react/package.json')), 'utf8');
const notices = [await text('../LICENSE'), await text('../NOTICE'), 'React, React DOM and Scheduler', reactLicense];
const result = await build({
  entryPoints: [new URL('playground.jsx', design).pathname], bundle: true, write: false,
  platform: 'browser', target: 'es2022', minify: true, charset: 'utf8',
  loader: { '.css': 'text', '.svg': 'dataurl', '.jpg': 'binary', '.png': 'binary' },
  define: { 'process.env.NODE_ENV': '"production"' },
  footer: { js: '/*!\n' + notices.join('\n') + '\n*/' },
});
// Keep relative gallery paths in the checkout. The single-file edition carries the same images inline.
const script = () => 'const TRIAL_GROUPS = ' + JSON.stringify(groups).replaceAll('<', '\\u003c') + ';\n' + result.outputFiles[0].text;
await writeFile(new URL('playground.js', design), script());
for (const item of all) {
  for (const view of [item.display, item.interactive].filter(Boolean)) view.image = images.get(view.image);
}
const html = (await text('index.html')).replace('<script src="playground.js"></script>', () => `<script>${script()}</script>`);
const cache = new URL('../.cache/', design);
await mkdir(cache, { recursive: true });
await writeFile(new URL('GenCard.html', cache), html);
console.log(`GenCard: ${all.length} examples, ${images.size} views → .cache/GenCard.html`);
