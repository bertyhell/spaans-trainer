// Uploads the app to s3://bertyhell/projects/spaans-1-2/, overwriting what is there.
// Credentials come from 1Password (item "spanish-trainer-updater-aws-s3-credentials" in my.1password.com) and are
// only passed to the aws cli through its environment, never written to disk.
// Skips dot files/folders and everything matched by .gitignore.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DEST = 's3://bertyhell/projects/spaans-1-2/';
const REGION = 'eu-central-1';
const OP_ITEM = 'spanish-trainer-updater-aws-s3-credentials';
const OP_ACCOUNT = 'my.1password.com'; // personal account, not the default work one

const run = (cmd, args, opts = {}) =>
  execFileSync(cmd, args, { cwd: ROOT, encoding: 'utf8', ...opts });

function getCredentials() {
  const fields = JSON.parse(run('op', [
    'item', 'get', OP_ITEM, '--account', OP_ACCOUNT,
    '--fields', 'label=username,label=password',
    '--reveal', '--format', 'json',
  ]));
  const value = (label) => fields.find((f) => f.label === label)?.value;
  const id = value('username');
  const secret = value('password');
  if (!id || !secret) throw new Error(`username/password missing in 1Password item "${OP_ITEM}"`);
  return { id, secret };
}

function listFiles() {
  // tracked + untracked files, minus anything .gitignore excludes
  return run('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'])
    .split('\0')
    .filter(Boolean)
    .filter((path) => !path.split('/').some((part) => part.startsWith('.')));
}

function awsEnv(id, secret) {
  // drop any profile/session from the shell so only the 1Password key is used
  const { AWS_PROFILE, AWS_SESSION_TOKEN, ...env } = process.env;
  return { ...env, AWS_ACCESS_KEY_ID: id, AWS_SECRET_ACCESS_KEY: secret };
}

const files = listFiles();
const { id, secret } = getCredentials();

const staging = mkdtempSync(join(tmpdir(), 'spaans-upload-'));
try {
  for (const file of files) cpSync(join(ROOT, file), join(staging, file));
  console.log(`Uploading ${files.length} files to ${DEST}`);
  run('aws', ['s3', 'cp', staging, DEST, '--recursive', '--region', REGION, '--only-show-errors'], {
    stdio: 'inherit',
    env: awsEnv(id, secret),
  });
  console.log('Done.');
} finally {
  rmSync(staging, { recursive: true, force: true });
}
