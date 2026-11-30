import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PRESETS, isPreset, presetFile } from './presets.js';

test('ships a set of stock avatars and banners', () => {
  assert.ok(PRESETS.avatar.length >= 6);
  assert.ok(PRESETS.banner.length >= 6);
  for (const kind of ['avatar', 'banner'] as const) for (const id of PRESETS[kind]) assert.ok(fs.existsSync(presetFile(kind, id)!));
});

test('only known ids resolve to a file', () => {
  assert.equal(isPreset('avatar', PRESETS.avatar[0]), true);
  assert.equal(isPreset('banner', PRESETS.avatar[0]), PRESETS.banner.includes(PRESETS.avatar[0]));
  for (const bad of ['../../package', '../avatar/x', '', null, 42, 'nope']) {
    assert.equal(presetFile('avatar', bad), null);
  }
});
