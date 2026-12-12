import { readFile, writeFile, access } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const packageFile = JSON.parse(await readFile('package.json', 'utf8'));
const zhRaw = await readFile('locale/zh.json', 'utf8');
const enRaw = await readFile('locale/en.json', 'utf8');
const assertNoDuplicateKeys = (raw, filePath) => {
  const uiBlock = raw.slice(raw.indexOf('"ui"'));
  const seen = new Set();
  for (const m of uiBlock.matchAll(/^\s*"([^"]+)"\s*:/gm)) {
    const k = m[1];
    if (k === 'ui') continue;
    assert(!seen.has(k), `Duplicate locale ui key "${k}" in ${filePath}`);
    seen.add(k);
  }
};
assertNoDuplicateKeys(zhRaw, 'locale/zh.json');
assertNoDuplicateKeys(enRaw, 'locale/en.json');
const zh = JSON.parse(zhRaw);
const en = JSON.parse(enRaw);
assert.deepEqual(Object.keys(zh.ui).sort(), Object.keys(en.ui).sort());

const sourceFiles = [
  'src/lib/icons.js',
  'src/lib/format.js',
  'src/components/Primitives.js',
  'src/components/TasksView.js',
  'src/components/RunsView.js',
  'src/components/CompareView.js',
  'src/components/RuntimeView.js',
  'src/components/FingerprintView.js',
  'src/components/ExperimentsView.js',
  'src/components/Modals.js',
  'src/client.js',
];

const parts = [];
for (const file of sourceFiles) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
  const raw = await readFile(file, 'utf8');
  const stripped = raw
    .replace(/^\s*import\s+[^;]+;\s*$/gm, '')
    .replace(/^export\s+(?=(?:async\s+)?(?:function|const|let|class)\b)/gm, '');
  parts.push(`// --- ${file} ---\n${stripped.trim()}`);
}

const css = await readFile('src/style.css', 'utf8');
const dictionaries = JSON.stringify({ zh: zh.ui, en: en.ui });

const built = `window.__ModuleLoader__.load({
  id: '@delthin/dsh-playground',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useRef, useMemo, useCallback, useSyncExternalStore } = React;
    const ID = '@delthin/dsh-playground:playground';
    const NS = 'playground-88e8a75e';
    const dictionaries = ${dictionaries};
    const css = ${JSON.stringify(css)};
    return {
      inject: ['slots', 'layout', 'locale'],
      apply(ctx) {
        for (const [lang, dictionary] of Object.entries(dictionaries)) {
          ctx.effect(() => ctx.locale.register(NS, lang, dictionary));
        }
        const t = ctx.locale.bind(NS);
        const api = async (input, signal) => {
          const response = await fetch('/api/playground-88e8a75e', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify(input),
            signal,
          });
          const result = await response.json();
          if (!response.ok || result.error) throw new Error(result.error || \`HTTP \${response.status}\`);
          return result.value;
        };

${parts.join('\n\n')}

        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: ID }, Page));
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: ID, order: 12, label: () => t('shortTitle') }, BrandIcon));
        ctx.effect(() => () => {
          if (ctx.layout.panelInfo.getSnapshot().activePanelId === ID) ctx.layout.selectPanel(null);
        });
      },
    };
  },
});
`;

await writeFile('client.js', built);
for (const file of ['client.js', 'core.js', 'index.js', 'fingerprint.js']) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}
const patch = JSON.parse(await readFile('cordis.patch.yml', 'utf8'));
for (const operation of patch) {
  assert.deepEqual(Object.keys(operation), ['insert']);
  for (const row of operation.insert) {
    assert(row.id.startsWith(packageFile.name + ':'));
    assert.equal(row.name, packageFile.name);
  }
}
for (const file of ['index.js', 'client.js', 'core.js', 'icon.svg', 'adapter/dsh_playground.py', 'README.md']) {
  await access(file);
}
execFileSync('python3', ['-c', "import ast,pathlib,xml.etree.ElementTree as E; ast.parse(pathlib.Path('adapter/dsh_playground.py').read_text()); E.parse('icon.svg')"], { stdio: 'inherit' });
console.log('Built Host, Client, locales and Harbor adapter. All exported entry points are present.');
