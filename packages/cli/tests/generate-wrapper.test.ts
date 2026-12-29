import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runCli } from '../src/index.ts';

const parser = await import('../src/generate-wrapper.ts').catch(error => {
  if (error.code === 'ERR_MODULE_NOT_FOUND' && error.url?.endsWith('/generate-wrapper.ts')) return undefined;
  throw error;
});

const argv = ['generate-wrapper', 'system-panel', '--project', 'consumer-app', '--target', 'src/components/SystemPanel.tsx'];
const expectedContent = "// Generated local import wrapper; requires the installed private Arise SDK.\n// Import @arise-ui/sdk-preview/styles.css and configure UIProvider explicitly.\nexport { SystemPanel, type SystemPanelProps } from '@arise-ui/sdk-preview';\n";

test('pure wrapper plan defaults to dry-run and returns only fixed public SDK re-export content', () => {
  assert.ok(parser, 'missing wrapper parser');
  const result = parser.parseGenerateWrapper(argv);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.plan, {
    command: 'generate-wrapper', slug: 'system-panel', mode: 'dry-run',
    projectPath: 'consumer-app', targetPath: 'src/components/SystemPanel.tsx',
    pathAssessment: 'lexical-only', packageName: '@arise-ui/sdk-preview',
    packageAssessment: 'not-checked', content: expectedContent, writes: [],
  });
  assert.ok(Object.isFrozen(result.plan));
  assert.ok(Object.isFrozen(result.plan.writes));
  assert.deepEqual(parser.parseGenerateWrapper([...argv, '--dry-run']), result);
  assert.deepEqual(parser.parseGenerateWrapper(argv), result);
});

test('explicit write is represented as requested intent, not a write or authorization receipt', () => {
  assert.ok(parser);
  const result = parser.parseGenerateWrapper([...argv, '--write']);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.plan.mode, 'write-requested');
  assert.equal(result.plan.pathAssessment, 'lexical-only');
  assert.equal(result.plan.packageAssessment, 'not-checked');
  assert.deepEqual(result.plan.writes, []);
  assert.equal(result.plan.content, expectedContent);
  const dot = parser.parseGenerateWrapper(['generate-wrapper', 'system-panel', '--target', 'components/SystemPanel.tsx', '--project', '.']);
  assert.equal(dot.ok, true);
  if (dot.ok) assert.equal(dot.plan.projectPath, '.');
});

test('parser refuses missing, conflicting, duplicate and unsupported flags and slugs', () => {
  assert.ok(parser);
  for (const args of [
    [], ['plan', ...argv.slice(1)], ['generate-wrapper', 'button', ...argv.slice(2)], ['generate-wrapper', 'system-panel'],
    ['generate-wrapper', 'system-panel', '--target', 'Output.tsx'], ['generate-wrapper', 'system-panel', '--project', '.'],
    [...argv, '--version', 'default'], [...argv, '--package', 'evil'], [...argv, '--overwrite'],
    [...argv, '--write', '--dry-run'], [...argv, '--dry-run', '--write'], [...argv, '--write', '--write'],
    [...argv, '--dry-run', '--dry-run'], [...argv, '--project', 'different'], [...argv, '--target', 'elsewhere.tsx'],
    [...argv, '--write=true'], [...argv, '--', 'surprise'], [...argv, 'surprise'],
    ['generate-wrapper', 'system-panel', '--project', '--write', '--target', 'Output.tsx'],
    ['generate-wrapper', 'system-panel', '--project', '.','--target'],
  ]) {
    const result = parser.parseGenerateWrapper(args);
    assert.equal(result.ok, false, JSON.stringify(args));
    assert.equal(Object.hasOwn(result, 'plan'), false);
  }
});

test('portable project/target syntax never resolves or normalizes unsafe path strings', () => {
  assert.ok(parser);
  const projectRejections = ['', ' ', '../app', 'app/../x', '/home/app', 'C:/app', 'C:\\app', 'a\\b', './app', 'app/', 'app//src', 'app/./src', 'app/..', 'app/a\n/b', 'app\n', 'a\0b', 'app/CON', 'NUL', 'app/node_modules', 'NODE_MODULES', '.git', 'a/' + 'x'.repeat(256), 'a b', 'café'];
  const targetRejections = ['', '.', 'a', '../a.tsx', '/a.tsx', 'C:/a.tsx', 'C:\\a.tsx', './a.tsx', 'a\\b.tsx', 'a//b.tsx', 'a/../b.tsx', 'a/./b.tsx', 'a/b.tsx/', 'a/b.ts', 'a/.tsx', 'a/x.TSX', 'a/a b.tsx', 'a/b\n.tsx', 'a/x\n/y.tsx', 'a/CON.tsx', 'COM1/x.tsx', '.git/x.tsx', 'node_modules/x.tsx', 'src/NODE_MODULES/x.tsx', 'a/' + 'x'.repeat(252) + '.tsx'];
  for (const projectPath of projectRejections) {
    assert.equal(parser.parseGenerateWrapper(['generate-wrapper', 'system-panel', '--project', projectPath, '--target', 'a.tsx']).ok, false, JSON.stringify(projectPath));
  }
  for (const targetPath of targetRejections) {
    assert.equal(parser.parseGenerateWrapper(['generate-wrapper', 'system-panel', '--project', '.', '--target', targetPath]).ok, false, JSON.stringify(targetPath));
  }
  for (const [projectPath, targetPath] of [['.', 'Panel.tsx'], ['apps/my_app', 'src/ui/SystemPanel.tsx'], ['my-app-2', 'components/Panel-2.tsx']]) {
    const result = parser.parseGenerateWrapper(['generate-wrapper', 'system-panel', '--project', projectPath, '--target', targetPath]);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.plan.projectPath, projectPath);
      assert.equal(result.plan.targetPath, targetPath);
    }
  }
});

test('sparse, inherited or non-string argument slots do not become wrapper requests', () => {
  assert.ok(parser);
  const sparse = [...argv];
  delete sparse[5];
  const inherited = [...argv];
  delete inherited[5];
  const prototype = Object.create(Array.prototype);
  Object.defineProperty(prototype, '5', { value: argv[5] });
  Object.setPrototypeOf(inherited, prototype);
  for (const args of [sparse, inherited, [...argv, 1], null]) {
    assert.equal(parser.parseGenerateWrapper(args as unknown as readonly string[]).ok, false);
  }
});

test('own argument accessors are rejected without executing getters', async t => {
  assert.ok(parser);
  for (const [label, index] of [['changing project getter', 3], ['throwing command getter', 0]] as const) {
    await t.test(label, () => {
      let reads = 0;
      const args = [...argv];
      Object.defineProperty(args, index, { get() {
        reads++;
        if (index === 0) throw new Error('getter executed');
        return reads === 1 ? 'app' : 42;
      } });
      const result = parser.parseGenerateWrapper(args);
      assert.equal(result.ok, false);
      assert.equal(reads, 0);
    });
  }
});

test('parser uses one descriptor snapshot rather than later argument property reads', () => {
  assert.ok(parser);
  const seen = new Map<PropertyKey, number>();
  const args = new Proxy([...argv], {
    get() { throw new Error('unexpected argument property read'); },
    getOwnPropertyDescriptor(target, key) {
      seen.set(key, (seen.get(key) ?? 0) + 1);
      return Reflect.getOwnPropertyDescriptor(target, key);
    },
  });
  assert.equal(parser.parseGenerateWrapper(args).ok, true);
  assert.deepEqual([...seen], [['length', 1], ...argv.map((_, index) => [String(index), 1])]);
  const revoked = Proxy.revocable([...argv], {});
  revoked.revoke();
  assert.equal(parser.parseGenerateWrapper(revoked.proxy).ok, false);
});

test('wrapper content names are actual public barrel exports and metadata runner cannot execute writes', () => {
  const barrel = readFileSync(new URL('../../../src/ui/index.ts', import.meta.url), 'utf8');
  assert.match(barrel, /export \{[^}]*\bSystemPanel\b[^}]*\} from '\.\/compositions\/system\/system-surfaces'/);
  assert.match(barrel, /export type \{[^}]*\bSystemPanelProps\b[^}]*\} from '\.\/compositions\/system\/system-surfaces'/);
  assert.equal(runCli([...argv, '--acknowledge-stable-project', '--write']).exitCode, 1);
  assert.doesNotMatch(readFileSync(new URL('../src/generate-wrapper.ts', import.meta.url), 'utf8'), /^\s*import\s/m);
  assert.match(runCli(['help']).stdout.join('\n'), /generate-wrapper.*--acknowledge-stable-project/);
  for (const file of ['index.ts','runner.ts','plan.ts']) {
    assert.doesNotMatch(readFileSync(new URL('../src/' + file, import.meta.url), 'utf8'), /from ['"][^'"]*generate-wrapper/);
  }
});
