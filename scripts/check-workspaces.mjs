import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import yaml from 'js-yaml';
import semver from 'semver';

const rootDir = fileURLToPath(new URL('../', import.meta.url));
process.env.npm_config_cache = path.join(rootDir, '.cache/npm');
const readJson = async (file) => JSON.parse(await readFile(path.join(rootDir, file), 'utf8'));
const root = await readJson('package.json');
assert.equal(root.private, true, 'The root workspace must never be published');
const changesets = await readJson('.changeset/config.json');
assert.deepEqual(changesets.fixed, [], 'Package versions must remain independent');
assert.deepEqual(changesets.linked, [], 'Package versions must remain independent');

const expected = new Map([
  ['feishu-notify', '@delthin/dsh-feishu-notify'],
  ['agent-roles', '@delthin/dsh-agent-roles'],
  ['codex-bridge', '@delthin/dsh-codex-bridge'],
  ['tool-wrap', '@delthin/dsh-tool-wrap'],
  ['global-pins', '@delthin/dsh-global-pins'],
  ['cardex', '@delthin/dsh-cardex'],
  ['gen-card', '@delthin/dsh-gen-card'],
  ['playground', '@delthin/dsh-playground'],
  ['session-search-index', '@delthin/dsh-session-search-index'],
]);
const serverOnly = new Set(['cardex', 'session-search-index']);
const selected = process.argv.find(arg => arg.startsWith('--package='))?.slice('--package='.length);
assert(!selected || expected.has(selected), 'Unknown workspace selection');
assert.deepEqual(root.workspaces, [...expected.keys()].sort().map(slug => 'packages/' + slug));
const directories = (await readdir(path.join(rootDir, 'packages'), {withFileTypes:true})).filter(e => e.isDirectory()).map(e => e.name).sort();
assert.deepEqual(directories, [...expected.keys()].sort());
const leaves = (value, prefix = '') => Object.entries(value).flatMap(([key, child]) => child && typeof child === 'object' && !Array.isArray(child) ? leaves(child, prefix + key + '.') : [prefix + key]).sort();

for (const [slug, name] of expected) {
  if (selected && slug !== selected) continue;
  const directory = path.join(rootDir, 'packages', slug);
  const pkg = await readJson('packages/' + slug + '/package.json');
  assert.equal(pkg.name, name);
  assert.notEqual(pkg.private, true, name + ' must be publishable');
  assert.equal(pkg.license, 'Apache-2.0');
  if (serverOnly.has(slug)) {
    assert.equal(pkg.dsh?.client, undefined, name + ' must stay server-only');
    assert.equal(pkg.exports?.['./client'], undefined);
  }
  assert.equal(pkg.publishConfig?.access, 'public');
  assert.equal(pkg.publishConfig?.registry, 'https://registry.npmjs.org');
  await access(path.join(directory, 'LICENSE'));
  assert.equal(pkg.repository?.url, 'git+https://github.com/Delthin/dsh-plugins.git');
  assert.equal(pkg.repository?.directory, 'packages/' + slug);
  assert(semver.valid(pkg.version), name + ' needs a valid independent version');
  assert(semver.validRange(pkg.engines?.node), name + ' needs Node compatibility');
  assert.match(pkg.engines?.dsh ?? '', /^>=/, name + ' must declare a tested minimum, not an exact host pin');
  const testedHost = slug === 'session-search-index' ? '0.2.3-alpha.4' : ['gen-card', 'playground'].includes(slug) ? '0.2.3-alpha.2' : slug === 'agent-roles' ? '0.2.2-rc.3' : '0.2.2-rc.1';
  assert(semver.satisfies(testedHost, pkg.engines.dsh), name + ' rejects tested host ' + testedHost);
  assert(semver.satisfies('0.2.3-alpha.4', pkg.engines.dsh), name + ' rejects the registry host');
  for (const version of ['0.3.0-alpha.1', '0.3.0-rc.1', '0.3.0-rc.2']) {
    assert(semver.satisfies(version, pkg.engines.dsh, { includePrerelease: true }), name + ' rejects DSH ' + version);
    for (const [dep, range] of Object.entries({...pkg.dependencies, ...pkg.peerDependencies})) {
      if (!dep.startsWith('@deepseek-ai/dsh-')) continue;
      assert.match(range, /^>=/, dep + ' must not pin the host');
      assert(semver.satisfies(version, range), name + ' rejects ' + dep + ' on DSH ' + version);
    }
  }
  for (const file of ['README.md', 'README.en.md', 'CHANGELOG.md']) await access(path.join(directory, file));
  assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml');
  const patch = yaml.load(await readFile(path.join(directory, 'cordis.patch.yml'), 'utf8'));
  const names = [];
  const visit = value => {
    if (!value || typeof value !== 'object') return;
    if (typeof value.name === 'string') names.push(value.name);
    for (const child of Object.values(value)) visit(child);
  };
  visit(patch);
  assert(names.includes(name), name + ' missing from bundle patch');
  if (slug === 'tool-wrap') assert(names.includes(name + '/origin-bootstrap'));
  for (const [key, target] of Object.entries(pkg.exports ?? {})) {
    assert.equal(typeof target, 'string', name + ': unsupported export ' + key);
    assert(target.startsWith('./') && !target.includes('..'), name + ': unsafe export target');
    if (!target.includes('*')) await access(path.join(directory, target));
  }
  if (!serverOnly.has(slug) && slug !== 'agent-roles') {
    const localeDir = path.join(directory, 'locale');
    const locales = (await readdir(localeDir)).filter(file => file.endsWith('.json')).sort();
    assert(locales.some(file => /^zh(?:-|\.)/.test(file)), name + ' needs a Chinese locale');
    assert(locales.some(file => /^en(?:-|\.)/.test(file)), name + ' needs an English locale');
    const keys = await Promise.all(locales.map(async file => leaves(JSON.parse(await readFile(path.join(localeDir, file), 'utf8')))));
    for (let i = 1; i < keys.length; i++) assert.deepEqual(keys[0], keys[i], name + ': translated locale keys differ: ' + locales[i]);
  }
  for (const script of ['check', 'test']) {
    assert(pkg.scripts?.[script], name + ' needs ' + script);
    const result = spawnSync('npm', ['run', script, '--workspace', name], {cwd:rootDir, stdio:'inherit'});
    if (result.error) throw result.error;
    assert.equal(result.status, 0, name + ': ' + script + ' failed');
  }
  if (slug === 'agent-roles') {
    const result = spawnSync(process.execPath, ['scripts/check-package.mjs'], {cwd:directory, stdio:'inherit'});
    if (result.error) throw result.error;
    assert.equal(result.status, 0, name + ': package contract check failed');
  }
}
console.log(selected ? `Workspace ${selected} passed manifest, patch and test checks.` : 'All independent workspace manifests, patches, applicable locales and tests passed.');
