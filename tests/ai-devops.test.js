'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const fsp = fs.promises;
const os = require('node:os');
const path = require('node:path');
const { createAiDevops } = require('../ai-devops');

async function fixture() {
  const base = await fsp.mkdtemp(path.join(os.tmpdir(), 'ai-devops-test-'));
  const root = path.join(base, 'project');
  const dataDir = path.join(base, 'state');
  await fsp.mkdir(root, { recursive: true });
  await fsp.writeFile(path.join(root, 'package.json'), JSON.stringify({ name: 'fixture', scripts: { test: 'node --test' } }));
  await fsp.writeFile(path.join(root, 'package-lock.json'), JSON.stringify({ name: 'fixture', lockfileVersion: 3, packages: { '': { name: 'fixture' } } }));
  await fsp.writeFile(path.join(root, 'server.js'), "'use strict';\n");
  await fsp.writeFile(path.join(root, 'install.sh'), '#!/bin/sh\n');
  await fsp.mkdir(path.join(root, '.github', 'workflows'), { recursive: true });
  await fsp.writeFile(path.join(root, '.github', 'workflows', 'release.yml'), 'name: Publish Release\\non: workflow_dispatch\\n');
  await fsp.writeFile(path.join(root, '.env'), 'SECRET_DO_NOT_COPY=hidden\n');
  await fsp.mkdir(path.join(root, 'data'), { recursive: true });
  await fsp.writeFile(path.join(root, 'data', 'users.json'), '[{"password":"private"}]');
  await fsp.mkdir(path.join(root, 'uploads'), { recursive: true });
  await fsp.writeFile(path.join(root, 'uploads', 'private.apk'), 'private');
  return { base, root, dataDir };
}

async function waitFor(getStatus, expected, timeout = 5000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const status = getStatus();
    if (status.status === expected) return status;
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  throw new Error('timed out waiting for ' + expected + '; got ' + getStatus().status);
}

test('AI DevOps runs fixed diagnostics in an isolated workspace and streams status', async t => {
  const f = await fixture();
  t.after(() => fsp.rm(f.base, { recursive: true, force: true }));
  const calls = [];
  const engine = createAiDevops({
    root: f.root,
    dataDir: f.dataDir,
    runCommand: async (command, args, options) => {
      calls.push({ command, args, cwd: options.cwd });
      assert.equal(fs.existsSync(path.join(options.cwd, '.env')), false);
      assert.equal(fs.existsSync(path.join(options.cwd, 'data', 'users.json')), false);
      assert.equal(fs.existsSync(path.join(options.cwd, 'uploads', 'private.apk')), false);
      assert.equal(fs.existsSync(path.join(options.cwd, '.github', 'workflows', 'release.yml')), true, 'hidden GitHub workflow must be copied into the isolated workspace');
      return { stdout: 'ok', stderr: '' };
    }
  });
  const events = [];
  const unsubscribe = engine.subscribe(event => events.push(event));
  t.after(unsubscribe);
  assert.equal(engine.start().accepted, true);
  assert.equal(engine.start().accepted, false, 'concurrent start must be rejected');
  const status = await waitFor(engine.getStatus, 'completed');
  const end = Date.now() + 2000;
  while (engine.isRunning() && Date.now() < end) await new Promise(resolve => setTimeout(resolve, 10));
  assert.equal(engine.isRunning(), false, 'runner persistence and cleanup must finish');
  assert.equal(status.progress, 100);
  assert.ok(status.checks.length >= 4);
  assert.ok(status.checks.every(x => x.status === 'passed'));
  assert.ok(calls.some(x => x.command === 'npm' && x.args[0] === 'ci'));
  assert.ok(calls.some(x => x.command === 'npm' && x.args[0] === 'test'));
  assert.ok(calls.some(x => x.command === 'bash' && x.args[0] === '-n'));
  assert.ok(events.some(x => x.type === 'progress'));
  assert.ok(events.some(x => x.type === 'completed'));
  assert.equal(status.releasePolicy, 'approval-required');
});

test('AI DevOps can stop a running diagnostic command', async t => {
  const f = await fixture();
  t.after(() => fsp.rm(f.base, { recursive: true, force: true }));
  let started;
  const startedPromise = new Promise(resolve => { started = resolve; });
  const engine = createAiDevops({
    root: f.root,
    dataDir: f.dataDir,
    runCommand: (_command, _args, options) => new Promise((_resolve, reject) => {
      started();
      options.signal.addEventListener('abort', () => {
        const error = new Error('aborted');
        error.name = 'AbortError';
        reject(error);
      }, { once: true });
    })
  });
  engine.start();
  await startedPromise;
  assert.equal(engine.stop(), true);
  const status = await waitFor(engine.getStatus, 'canceled');
  assert.equal(status.phase, 'canceled');
  const end = Date.now() + 2000;
  while (engine.isRunning() && Date.now() < end) await new Promise(resolve => setTimeout(resolve, 10));
  assert.equal(engine.isRunning(), false, 'runner cleanup must finish before asserting stop state');
  assert.equal(engine.stop(), false);
});

test('AI DevOps clears only diagnostic history and preserves settings and project data', async t => {
  const f = await fixture();
  t.after(() => fsp.rm(f.base, { recursive: true, force: true }));
  const engine = createAiDevops({ root: f.root, dataDir: f.dataDir, runCommand: async (command, args) => {
    if (command === 'npm' && args[0] === 'test') { const error = new Error('test failure'); error.code = 1; error.stdout = 'not ok 1 - example'; throw error; }
    return { stdout: 'ok', stderr: '' };
  } });
  engine.start();
  await waitFor(engine.getStatus, 'failed');
  const end = Date.now() + 2000;
  while (engine.isRunning() && Date.now() < end) await new Promise(resolve => setTimeout(resolve, 10));
  assert.equal(engine.getStatus().status, 'failed');
  const cleared = await engine.clearHistory();
  assert.equal(cleared.status, 'idle');
  assert.equal(cleared.progress, 0);
  assert.equal(cleared.checks.length, 0);
  assert.equal(cleared.logs.length, 0);
  assert.equal(cleared.lastFailure, null);
  assert.equal(cleared.analysis, '');
  assert.equal(fs.existsSync(path.join(f.root, '.env')), true);
  assert.equal(fs.existsSync(path.join(f.root, 'data', 'users.json')), true);
  assert.equal(fs.existsSync(path.join(f.root, 'uploads', 'private.apk')), true);
});

test('AI DevOps refuses to clear diagnostic history while a run is active', async t => {
  const f = await fixture();
  t.after(() => fsp.rm(f.base, { recursive: true, force: true }));
  let started;
  const startedPromise = new Promise(resolve => { started = resolve; });
  const engine = createAiDevops({ root: f.root, dataDir: f.dataDir, runCommand: (_command, _args, options) => new Promise((_resolve, reject) => {
    started(); options.signal.addEventListener('abort', () => { const error = new Error('aborted'); error.name = 'AbortError'; reject(error); }, { once: true });
  }) });
  engine.start(); await startedPromise;
  await assert.rejects(engine.clearHistory(), /امکان پاک‌سازی گزارش/);
  engine.stop(); await waitFor(engine.getStatus, 'canceled');
});

test('AI DevOps marks a persisted in-progress job as interrupted after restart', async t => {
  const f = await fixture();
  t.after(() => fsp.rm(f.base, { recursive: true, force: true }));
  await fsp.mkdir(f.dataDir, { recursive: true });
  await fsp.writeFile(path.join(f.dataDir, 'ai-devops-state.json'), JSON.stringify({ status: 'running', phase: 'tests', logs: [], checks: [] }));
  const engine = createAiDevops({ root: f.root, dataDir: f.dataDir, runCommand: async () => ({ stdout: '', stderr: '' }) });
  assert.equal(engine.getStatus().status, 'interrupted');
  assert.match(engine.getStatus().error, /راه‌اندازی مجدد/);
});


test('failed command retains redacted stdout and stderr in a copyable diagnostic report', async t => {
  const f = await fixture();
  t.after(() => fsp.rm(f.base, { recursive: true, force: true }));
  const engine = createAiDevops({
    root: f.root,
    dataDir: f.dataDir,
    runCommand: async (command, args) => {
      if (command === 'npm' && args[0] === 'test') {
        const error = new Error('Command failed: npm test');
        error.code = 1;
        error.stdout = 'TAP version 13\nnot ok 1 - sample assertion';
        error.stderr = 'Error: expected value; API_KEY=sk-test-secret-123456789';
        throw error;
      }
      return { stdout: 'ok', stderr: '' };
    }
  });
  engine.start();
  await waitFor(engine.getStatus, 'failed');
  const end = Date.now() + 2000;
  while (engine.isRunning() && Date.now() < end) await new Promise(resolve => setTimeout(resolve, 10));
  const status = engine.getStatus();
  assert.equal(engine.isRunning(), false, 'runner cleanup and state persistence must finish before inspecting the report');
  assert.equal(status.lastFailure.command, 'npm test');
  assert.equal(status.lastFailure.exitCode, 1);
  assert.match(status.lastFailure.stdout, /not ok 1/);
  assert.match(status.lastFailure.stderr, /expected value/);
  assert.doesNotMatch(status.lastFailure.stderr, /sk-test-secret-123456789/);
  const report = engine.getDiagnosticReport();
  assert.match(report, /## Parsed test failures/);
  assert.match(report, /- not ok 1 - sample assertion/);
  assert.match(report, /## Last failed command/);
  assert.match(report, /TAP version 13/);
  assert.match(report, /expected value/);
  assert.doesNotMatch(report, /sk-test-secret-123456789/);
});


test('default process runner publishes command output events while the process is running', async t => {
  const { PassThrough } = require('node:stream');
  const { EventEmitter } = require('node:events');
  const f = await fixture();
  t.after(() => fsp.rm(f.base, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }));
  const events = [];
  const engine = createAiDevops({
    root: f.root,
    dataDir: f.dataDir,
    spawnCommand: () => {
      const child = new EventEmitter();
      child.stdout = new PassThrough();
      child.stderr = new PassThrough();
      child.kill = () => true;
      setImmediate(() => {
        child.stdout.write('streamed test output\\n');
        child.stdout.end();
        child.stderr.end();
        child.emit('close', 0, null);
      });
      return child;
    }
  });
  const unsubscribe = engine.subscribe(event => events.push(event));
  t.after(unsubscribe);
  engine.start();
  await waitFor(engine.getStatus, 'completed');
  // The completed event is emitted before the final queued state-file write settles.
  // Wait for the runner's finally block so fixture teardown cannot race that write.
  const cleanupDeadline = Date.now() + 2000;
  while (engine.isRunning() && Date.now() < cleanupDeadline) {
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  assert.equal(engine.isRunning(), false, 'runner persistence must finish before fixture teardown');
  assert.ok(events.some(event => event.type === 'log' && event.data.level === 'output' && /streamed test output/.test(event.data.detail)));
});
