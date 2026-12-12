import assert from 'node:assert/strict';
import semver from 'semver';
import { spawnSync } from 'node:child_process';
import { readFile, writeFile, mkdir, readdir, copyFile, cp, mkdtemp, realpath, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const cache = path.join(root, '.cache/npm');
const output = path.join(root, '.cache/packs');
await mkdir(output, {recursive:true});
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const baseEnv = {...process.env, npm_config_cache:cache};
const slugs = ['feishu-notify', 'agent-roles', 'codex-bridge', 'tool-wrap', 'global-pins', 'cardex', 'gen-card', 'playground', 'session-search-index'];
const serverOnly = new Set(['cardex', 'session-search-index']);
const selected = process.argv.find(arg => arg.startsWith('--package='))?.slice('--package='.length);
assert(!selected || slugs.includes(selected), 'Unknown workspace selection');
const results = [];
function run(command, args, cwd, env = baseEnv, json = false) {
  const result = spawnSync(command, args, {cwd, env, encoding:'utf8', maxBuffer:32 * 1024 * 1024, shell:process.platform === 'win32'});
  if (result.error) throw result.error;
  if (!json && result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  assert.equal(result.status, 0, command + ' failed in ' + cwd + (json ? '\n' + result.stdout : ''));
  return json ? JSON.parse(result.stdout) : result.stdout;
}
for (const slug of slugs) {
  if (selected && slug !== selected) continue;
  const source = path.join(root, 'packages', slug);
  const pkg = JSON.parse(await readFile(path.join(source, 'package.json'), 'utf8'));
  const packed = run(npm, ['pack', '--json', '--ignore-scripts', '--pack-destination', output], source, baseEnv, true)[0];
  assert.equal(packed.name, pkg.name);
  const files = new Set(packed.files.map(file => file.path));
  for (const file of ['package.json', 'README.md', 'README.en.md', 'CHANGELOG.md', 'index.js', 'cordis.patch.yml']) assert(files.has(file), pkg.name + ' missing packaged file: ' + file);
  if (slug === 'cardex') {
    for (const file of ['assets/template.html', 'assets/graph.js', 'assets/graph.css', 'prompts/knowledge-card.md']) assert(files.has(file), pkg.name + ' missing packaged file: ' + file);
    assert(!files.has('client.js'), pkg.name + ' must be server-only');
    assert(!Object.hasOwn(pkg.exports, './client'), pkg.name + ' must not export a client');
  } else if (!serverOnly.has(slug)) assert(files.has('client.js'), pkg.name + ' missing packaged file: client.js');
  if (serverOnly.has(slug)) {
    assert.equal(pkg.dsh?.client, undefined);
    assert.equal(pkg.exports?.['./client'], undefined);
    assert(!files.has('client.js'), pkg.name + ' must remain server-only');
  }
  assert(files.has('LICENSE'));
  assert(files.has('NOTICE'));
  if (['agent-roles', 'codex-bridge'].includes(slug)) assert(files.has('LICENSE-MIT-legacy'));
  for (const file of files) {
    assert(!file.includes('..') && !path.isAbsolute(file), 'Unsafe packed path: ' + file);
    const taskAsset = slug === 'playground' && /^seeds\/[^/]+\/(?:tests|solution|environment)\//.test(file);
    assert(!/(?:^|\/)(?:node_modules|__pycache__|home|profiles?|\.github)(?:\/|$)|\.(?:tgz|log|pyc)$/.test(file), 'Private runtime package file: ' + file);
    assert(taskAsset || !/(?:^|\/)(?:test|tests|scripts)(?:\/|$)|\.test\.[cm]?js$/.test(file), 'Unexpected runtime package file: ' + file);
    assert(!/(?:seed-roles|roles|runs)\.json$/.test(file), 'Private role data in tarball');
  }
  for (const target of Object.values(pkg.exports ?? {})) {
    if (target.includes('*')) {
      const [before, after] = target.slice(2).split('*');
      assert([...files].some(file => file.startsWith(before) && file.endsWith(after)), pkg.name + ' empty export wildcard: ' + target);
    } else assert(files.has(target.slice(2)), pkg.name + ' exports an unpackaged target: ' + target);
  }
  const minimum = slug === 'session-search-index' ? '0.2.3-alpha.4' : ['gen-card', 'playground'].includes(slug) ? '0.2.3-alpha.2' : slug === 'agent-roles' ? '0.2.2-rc.3' : '0.2.2-rc.1';
  const hosts = slug === 'tool-wrap' ? ['0.2.2-rc.1', '0.2.2-rc.3', '0.2.3-alpha.4'] : slug === 'agent-roles' ? [minimum, '0.2.3-alpha.4'] : [minimum];
  for (const host of hosts) {
    if (host.startsWith('0.2.3-alpha.') && Number(process.versions.node.split('.')[0]) < 24) {
      console.log('DSH 0.2.3 alpha requires Node 24 or newer; the Node 24 CI job covers this fixture.');
      continue;
    }
    const fixture = await realpath(await mkdtemp(path.join(tmpdir(), 'dsh-plugin-pack-')));
    console.log('\nIsolated fixture: ' + pkg.name + ' on DSH ' + host + ' -> ' + fixture);
    const registryHost = host === '0.2.3-alpha.4';
    const alphaHost = host.startsWith('0.2.3-alpha.');
    const dependencies = {...pkg.devDependencies};
    for (const name of Object.keys(dependencies)) if (name.startsWith('@deepseek-ai/dsh-')) {
      if (registryHost && name.startsWith('@deepseek-ai/dsh-tool-executor-')) delete dependencies[name];
      else dependencies[name] = host;
    }
    if (alphaHost) {
      // app-boot's floating plugin peers must match the Cordis alpha under test.
      if (dependencies['@deepseek-ai/dsh-app-boot']) {
        dependencies['@deepseek-ai/cordis-plugin-group'] = '1.2.0-alpha.3';
        dependencies['@deepseek-ai/cordis-plugin-include'] = '1.2.0-alpha.3';
      }
      if (dependencies['@deepseek-ai/dsh-app-boot'] || dependencies['@deepseek-ai/cordis-plugin-loader']) dependencies['@deepseek-ai/cordis-plugin-loader'] = '1.2.0-alpha.3';
      if (slug === 'tool-wrap') {
        dependencies['@deepseek-ai/dsh-tool-registry-ptc'] = host;
        dependencies['@deepseek-ai/dsh-session-format-v3-to-v4'] = host;
      }
      dependencies['@deepseek-ai/cordis'] = '4.2.0-alpha.3';
      dependencies['@deepseek-ai/schemastery'] = '3.20.0-alpha.3';
    }
    for (const name of Object.keys(pkg.peerDependencies ?? {})) {
      if (pkg.peerDependenciesMeta?.[name]?.optional && !semver.satisfies(host, pkg.peerDependencies[name])) continue;
      if (name.startsWith('@deepseek-ai/dsh-')) dependencies[name] = host;
      else if (name === '@deepseek-ai/cordis') dependencies[name] = alphaHost ? '4.2.0-alpha.3' : '4.1.0';
      else if (name === '@deepseek-ai/schemastery') dependencies[name] = alphaHost ? '3.20.0-alpha.3' : '3.19.0';
      else dependencies[name] ??= pkg.peerDependencies[name];
    }
    if (['feishu-notify', 'codex-bridge'].includes(slug)) dependencies.zod = '4.6.6';
    const archive = path.join(fixture, packed.filename);
    await copyFile(path.join(output, packed.filename), archive);
    dependencies[pkg.name] = 'file:./' + packed.filename;
    await writeFile(path.join(fixture, 'package.json'), JSON.stringify({name:'isolated-plugin-fixture',version:'0.0.0',private:true,type:'module',dependencies}, null, 2) + '\n');
    const profile = path.join(fixture, 'empty-profile');
    await mkdir(profile);
    const env = {...baseEnv, DSH_HOME:profile, DSH_PROFILE_DIR:profile, NODE_PATH:''};
    run(npm, ['install', '--ignore-scripts', '--no-audit', '--no-fund', '--registry=https://registry.npmjs.org'], fixture, env);
    const installed = path.join(fixture, 'node_modules', ...pkg.name.split('/'));
    assert((await realpath(installed)).startsWith(fixture + path.sep), 'Installed package must not be a workspace symlink');
    const check = [
      "import assert from 'node:assert/strict';",
      "import { readFile } from 'node:fs/promises';",
      "import { fileURLToPath } from 'node:url';",
      'const name = ' + JSON.stringify(pkg.name) + ';',
      'const fixture = ' + JSON.stringify(fixture + path.sep) + ';',
      'const resolved = fileURLToPath(import.meta.resolve(name));',
      "assert(resolved.startsWith(fixture), 'Runtime resolved outside fixture: ' + resolved);",
      'const plugin = await import(name);',
      "assert.equal(typeof plugin.apply, 'function');",
      ...(['feishu-notify', 'codex-bridge'].includes(slug) ? [
        "const { createRequire } = await import('node:module');",
        "assert.equal(createRequire(resolved)('zod/package.json').version, '4.6.6', 'Fixture must exercise the actual minimum Zod version');",
      ] : []),
      'const manifest = JSON.parse(await readFile(new URL(\'./node_modules/\' + name + \'/package.json\', import.meta.url), \'utf8\'));',
      ...(serverOnly.has(slug) ? [
        "assert.equal(manifest.exports['./client'], undefined);",
        "await assert.rejects(import(name + '/client'), {code: 'ERR_PACKAGE_PATH_NOT_EXPORTED'});",
      ] : [
        'const registrations = [];',
        'globalThis.window = {__ModuleLoader__:{load:entry => registrations.push(entry)}};',
        "await import(name + '/client');",
        'assert.equal(registrations.length, 1);',
        'assert.equal(registrations[0].id, name);',
        "assert.equal(typeof registrations[0].factory, 'function');",
      ]),
      "if (manifest.exports['./origin-bootstrap']) assert.equal(typeof (await import(name + '/origin-bootstrap')).apply, 'function');",
      "console.log('Isolated runtime imports and client registration passed: ' + name);",
    ].join('\n');
    await writeFile(path.join(fixture, 'verify.mjs'), check + '\n');
    run(process.execPath, ['verify.mjs'], fixture, env);
    // Copy tests and their fixtures only. Runtime modules must come from the tarball.
    for (const entry of await readdir(source, {withFileTypes:true})) {
      if (entry.isFile() && /\.test\.[cm]?js$/.test(entry.name)) await copyFile(path.join(source, entry.name), path.join(installed, entry.name));
      if (entry.isDirectory() && ['test', 'tests', 'fixtures'].includes(entry.name)) await cp(path.join(source, entry.name), path.join(installed, entry.name), {recursive:true});
    }
    if (registryHost) {
      if (slug === 'tool-wrap') run(process.execPath, ['host-support/adapter.mjs', '--apply', '--root', fixture], installed, env);
      const regression = slug === 'tool-wrap' ? 'test/registry.test.js' : 'registry-runtime.test.mjs';
      run(process.execPath, ['--test', regression], installed, env);
    } else run(npm, ['test'], installed, env);
    results.push({name:pkg.name,version:pkg.version,tarball:packed.filename,files:files.size,integrity:packed.integrity,host});
    assert.equal(path.dirname(fixture), await realpath(tmpdir()));
    assert(path.basename(fixture).startsWith('dsh-plugin-pack-'));
    await rm(fixture, {recursive:true});
  }
}
await writeFile(path.join(output, 'validation.json'), JSON.stringify({node:process.version,hosts:[...new Set(results.map(result => result.host))],packages:results}, null, 2) + '\n');
console.log(selected ? `\n${selected} tarball passed isolated imports and copied tests.` : '\nAll tarballs installed independently and passed runtime imports plus copied tests.');
