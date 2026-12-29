// Correr con: node --test .claude/hooks/no-leer-pesado.test.mjs
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import assert from 'node:assert/strict';

const cwd = mkdtempSync(join(tmpdir(), 'hook-'));
mkdirSync(join(cwd, '.claude'));
writeFileSync(join(cwd, 'grande.png'), Buffer.alloc(600 * 1024));
writeFileSync(join(cwd, 'chica.png'), 'x');
after(() => rmSync(cwd, { recursive: true }));

const bloquea = (tool_name, tool_input) => {
  const r = spawnSync(process.execPath, [join(import.meta.dirname, 'no-leer-pesado.mjs')], {
    input: JSON.stringify({ tool_name, tool_input, cwd }), encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: cwd },
  });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.includes('"deny"');
};
const bash = (command) => bloquea('Bash', { command });

test('bloquea lo pesado', () => {
  for (const f of ['/x/node_modules/a.js', '/x/dist/a.js', 'build/a', '.next/a', 'package-lock.json', 'pnpm-lock.yaml', 'yarn.lock', 'a.zip', 'v.mp4', 'grande.png']) assert.ok(bloquea('Read', { file_path: f }), f);
  assert.ok(bloquea('Grep', { pattern: 'x', path: 'node_modules' }));
  assert.ok(bloquea('Glob', { pattern: 'node_modules/**/*.js' }));
  for (const c of ['cat package-lock.json', 'cd x && head -50 "dist/a.js"', 'rtk grep -rn foo node_modules/react', 'ls | cat dist/a']) assert.ok(bash(c), c);
});

test('deja pasar lo normal', () => {
  for (const f of ['/x/src/App.tsx', 'package.json', 'src/build.ts', 'chica.png']) assert.ok(!bloquea('Read', { file_path: f }), f);
  assert.ok(!bloquea('Grep', { pattern: 'node_modules', glob: '!node_modules' }));
  for (const c of ['npm ci', 'npm run check', 'npm test 2>&1 | tail -20', 'npm run e2e -- e2e/hoy.spec.ts --trace off', 'npm run test:hotmart', 'git diff', 'git add package-lock.json', 'rm -rf dist', 'ls dist', 'grep node_modules .gitignore', 'grep -rn foo src --exclude-dir node_modules', "rg foo -g '!dist'"]) assert.ok(!bash(c), c);
});

test('el permiso temporal abre la lectura', () => {
  writeFileSync(join(cwd, '.claude/permitir-lectura'), '');
  assert.ok(!bloquea('Read', { file_path: 'package-lock.json' }));
});
