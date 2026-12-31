'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const fsp = fs.promises;
const os = require('node:os');
const path = require('node:path');
const { createAiDevops } = require('../ai-devops');

async function fixture(t, runCommand, fetch, deployWorker, deploymentStatusFile) {
  const base = await fsp.mkdtemp(path.join(os.tmpdir(), 'ai-devops-repair-test-'));
  const root = path.join(base, 'project');
  const dataDir = path.join(base, 'data');
  await fsp.mkdir(path.join(root, 'public'), { recursive: true });
  await fsp.writeFile(path.join(root, 'package.json'), JSON.stringify({ name: 'fixture', version: '1.0.0', scripts: { test: 'node --test' } }));
  await fsp.writeFile(path.join(root, 'package-lock.json'), JSON.stringify({ name: 'fixture', lockfileVersion: 3, packages: { '': { name: 'fixture' } } }));
  await fsp.writeFile(path.join(root, 'server.js'), "'use strict';\n");
  await fsp.writeFile(path.join(root, 'public', 'admin.js'), 'const oldValue = true;\n');
  await fsp.writeFile(path.join(root, '.env'), 'SECRET_DO_NOT_COPY=private\n');
  const engine = createAiDevops({ root, dataDir, secret: 'test-session-secret-that-is-long-enough', runCommand, fetch, deployWorker, deploymentStatusFile });
  t.after(() => fsp.rm(base, { recursive: true, force: true }));
  return { base, root, dataDir, engine };
}

function aiFetch(edits) {
  return async (_url, options) => {
    const body = JSON.parse(options.body);
    if (body.input === 'Reply with exactly: AI DevOps connection OK.') {
      return { ok: true, json: async () => ({ output_text: 'AI DevOps connection OK.' }) };
    }
    return { ok: true, json: async () => ({ output_text: JSON.stringify({ summary: 'اصلاح رابط کاربری', edits }) }) };
  };
}

test('AI settings are optional, encrypted at rest and survive restart with the same session secret', async t => {
  const f = await fixture(t, async () => ({ stdout: '', stderr: '' }), aiFetch([]));
  assert.equal(f.engine.getSettings().enabled, false);
  assert.equal(f.engine.getStatus().aiConfigured, false);
  const saved = await f.engine.saveSettings({ enabled: true, model: 'gpt-6.2', apiKey: 'sk-test-secret-value-123456789' });
  assert.equal(saved.configured, true);
  assert.equal(saved.keyConfigured, true);
  assert.equal(JSON.stringify(saved).includes('sk-test-secret-value'), false);
  const encrypted = await fsp.readFile(path.join(f.dataDir, 'ai-devops-settings.enc.json'), 'utf8');
  assert.equal(encrypted.includes('sk-test-secret-value'), false);
  assert.equal((await f.engine.testConnection()).ok, true);
  const restarted = createAiDevops({ root: f.root, dataDir: f.dataDir, secret: 'test-session-secret-that-is-long-enough' });
  assert.equal(restarted.getSettings().enabled, true);
  assert.equal(restarted.getSettings().model, 'gpt-6.2');
  assert.equal(restarted.getSettings().keyConfigured, true);
  await restarted.saveSettings({ enabled: false, clearKey: true });
  assert.equal(restarted.getSettings().keyConfigured, false);
});

test('AI repair is staged, diffed, tested, manager-approved and backed up before deploy', async t => {
  const runCommand = async () => ({ stdout: 'ok', stderr: '' });
  const f = await fixture(t, runCommand, aiFetch([{ path: 'public/admin.js', content: 'const repairedValue = true;\n' }]));
  await f.engine.saveSettings({ enabled: true, model: 'gpt-6.2', apiKey: 'sk-test-secret-value-123456789' });
  const ready = await f.engine.generateRepair({ prompt: 'اصلاح یک باگ نمایشی' });
  assert.equal(ready.status, 'awaiting-approval');
  assert.equal(ready.proposal.status, 'awaiting-approval');
  assert.match(ready.proposal.edits[0].diff, /-const oldValue/);
  assert.match(ready.proposal.edits[0].diff, /\+const repairedValue/);
  assert.equal(ready.proposal.edits[0].before, undefined, 'status API must not expose original source contents');
  assert.equal(ready.proposal.edits[0].after, undefined, 'status API must not expose replacement source contents');
  assert.equal(await fsp.readFile(path.join(f.root, 'public', 'admin.js'), 'utf8'), 'const oldValue = true;\n', 'live source must remain unchanged before approval');
  const deployed = await f.engine.approveRepair(ready.proposal.id);
  assert.equal(deployed.proposal.status, 'deployed');
  assert.equal(await fsp.readFile(path.join(f.root, 'public', 'admin.js'), 'utf8'), 'const repairedValue = true;\n');
  assert.equal(fs.existsSync(path.join(f.dataDir, 'ai-devops-backups', ready.proposal.id, 'public', 'admin.js')), true);
});

test('AI repair automatically rolls back frontend files when post-deploy tests fail', async t => {
  let failLiveTests = true;
  const runCommand = async (command, args, options) => {
    if (failLiveTests && options.cwd.endsWith('/project') && command === 'npm' && args[0] === 'test') {
      const error = new Error('post-deploy tests failed');
      error.stdout = '';
      error.stderr = 'test failure';
      throw error;
    }
    return { stdout: 'ok', stderr: '' };
  };
  const f = await fixture(t, runCommand, aiFetch([{ path: 'public/admin.js', content: 'const repairedValue = true;\n' }]));
  await f.engine.saveSettings({ enabled: true, model: 'gpt-6.2', apiKey: 'sk-test-secret-value-123456789' });
  const ready = await f.engine.generateRepair({ prompt: 'اصلاح یک باگ نمایشی' });
  await assert.rejects(() => f.engine.approveRepair(ready.proposal.id), /post-deploy tests failed/);
  assert.equal(await fsp.readFile(path.join(f.root, 'public', 'admin.js'), 'utf8'), 'const oldValue = true;\n');
  assert.equal(f.engine.getStatus().proposal.status, 'rolled-back');
  assert.equal(f.engine.getStatus().status, 'rolled-back');
});

test('manager can reject a staged repair without touching live files', async t => {
  const f = await fixture(t, async () => ({ stdout: 'ok', stderr: '' }), aiFetch([{ path: 'public/admin.js', content: 'const repairedValue = true;\n' }]));
  await f.engine.saveSettings({ enabled: true, model: 'gpt-6.2', apiKey: 'sk-test-secret-value-123456789' });
  const ready = await f.engine.generateRepair({ prompt: 'اصلاح یک باگ نمایشی' });
  const rejected = await f.engine.discardRepair(ready.proposal.id);
  assert.equal(rejected.proposal.status, 'rejected');
  assert.equal(await fsp.readFile(path.join(f.root, 'public', 'admin.js'), 'utf8'), 'const oldValue = true;\n');
});

test('backend repair is queued for the privileged restart worker and status survives restart', async t => {
  const statusFile = path.join(os.tmpdir(), 'ai-devops-worker-status-' + Date.now() + '.json');
  t.after(() => fsp.rm(statusFile, { force: true }));
  const deployWorker = async ({ proposalId }) => {
    const job = path.join(baseDataDir, 'ai-devops-deploy', 'queue', proposalId);
    const manifest = JSON.parse(await fsp.readFile(path.join(job, 'manifest.json'), 'utf8'));
    assert.equal(manifest.proposalId, proposalId);
    assert.deepEqual(manifest.files.map(x => x.path), ['server.js']);
    const payload = await fsp.readFile(path.join(job, 'payload', 'server.js'));
    assert.equal(require('node:crypto').createHash('sha256').update(payload).digest('hex'), manifest.files[0].sha256);
    await fsp.copyFile(path.join(job, 'payload', 'server.js'), path.join(projectRoot, 'server.js'));
    await fsp.writeFile(statusFile, JSON.stringify({ state: 'success', proposalId, phase: 'complete', progress: 100, message: 'deployed' }));
  };
  let projectRoot, baseDataDir;
  const f = await fixture(t, async () => ({ stdout: 'ok', stderr: '' }), aiFetch([{ path: 'server.js', content: "'use strict';\n// backend repair\n" }]), deployWorker, statusFile);
  projectRoot = f.root; baseDataDir = f.dataDir;
  await f.engine.saveSettings({ enabled: true, model: 'gpt-6.2', apiKey: 'sk-test-secret-value-123456789' });
  const ready = await f.engine.generateRepair({ prompt: 'اصلاح باگ بک‌اند' });
  assert.equal(ready.status, 'awaiting-approval');
  assert.equal(await fsp.readFile(path.join(f.root, 'server.js'), 'utf8'), "'use strict';\n", 'live backend must remain unchanged before approval');
  const result = await f.engine.approveRepair(ready.proposal.id);
  assert.equal(result.status, 'completed');
  assert.equal(result.proposal.status, 'deployed');
  assert.match(await fsp.readFile(path.join(f.root, 'server.js'), 'utf8'), /backend repair/);
  await fsp.rm(statusFile, { force: true });
});

test('AI repair rejects dependency manifests and other files outside the runtime allowlist', async t => {
  const f = await fixture(t, async () => ({ stdout: 'ok', stderr: '' }), aiFetch([{ path: 'package.json', content: '{"version":"0.0.0"}' }]));
  await f.engine.saveSettings({ enabled: true, model: 'gpt-6.2', apiKey: 'sk-test-secret-value-123456789' });
  await assert.rejects(() => f.engine.generateRepair({ prompt: 'تغییر فایل وابستگی' }), /غیرمجاز/);
  assert.equal(JSON.parse(await fsp.readFile(path.join(f.root, 'package.json'), 'utf8')).version, '1.0.0');
});
