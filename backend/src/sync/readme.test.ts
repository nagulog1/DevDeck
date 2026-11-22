import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractFeatures, parseGithubRepo } from './readme.js';

test('extractFeatures takes bullets from the Features section only', () => {
  const md = `# App\n\n- not a feature\n\n## Features\n\n- **Fast** search 🚀\n- [Auth](x) with Google\n* Offline mode\n\n## Install\n\n- npm i\n`;
  assert.deepEqual(extractFeatures(md), ['Fast search', 'Auth with Google', 'Offline mode']);
});

test('extractFeatures caps at 4, shortens long lines, ignores code fences', () => {
  const long = 'Smart caching: ' + 'x'.repeat(200);
  const md = `## Key Features\n- a1b\n- a2b\n- a3b\n- ${long}\n- a5b\n\`\`\`\n- ignored\n\`\`\``;
  const f = extractFeatures(md);
  assert.equal(f.length, 4);
  assert.equal(f[3], 'Smart caching');
});

test('extractFeatures returns [] with no features section', () => {
  assert.deepEqual(extractFeatures('# Hi\n\n- one\n- two'), []);
});

test('parseGithubRepo only accepts github.com repo urls', () => {
  assert.deepEqual(parseGithubRepo('https://github.com/a/b.git'), { owner: 'a', repo: 'b' });
  assert.equal(parseGithubRepo('https://github.com/a'), null);
  assert.equal(parseGithubRepo('https://evil.com/a/b'), null);
});
