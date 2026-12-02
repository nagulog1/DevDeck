import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { stripImageMetadata } from './imageClean.js';

// A 4x2 photo with GPS and camera EXIF, stored sideways (orientation 6 = rotate 90° to display).
async function phonePhoto(format: 'jpeg' | 'png' | 'webp') {
  return sharp({ create: { width: 4, height: 2, channels: 3, background: '#c33' } })
    .withMetadata({ orientation: 6 })
    .withExif({ IFD0: { Make: 'PhoneCo', Model: 'X1' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '51/1 30/1 0/1' } })
    .withXmp('<x:xmpmeta xmlns:x="adobe:ns:meta/"><secret>here</secret></x:xmpmeta>')
    .toFormat(format).toBuffer();
}

for (const [format, mime] of [['jpeg', 'image/jpeg'], ['png', 'image/png'], ['webp', 'image/webp']] as const) {
  test(`strips EXIF, GPS and XMP from ${format}`, async () => {
    const input = await phonePhoto(format);
    const before = await sharp(input).metadata();
    assert.ok(before.exif, 'fixture should carry EXIF');
    assert.equal(before.orientation, 6);
    assert.ok(input.includes('PhoneCo'));

    const out = await stripImageMetadata(input, mime);
    const after = await sharp(out).metadata();
    assert.equal(after.format, format);
    assert.equal(after.exif, undefined);
    assert.equal(after.xmp, undefined);
    assert.equal(after.orientation, undefined);
    for (const s of ['PhoneCo', 'GPS', 'secret']) assert.ok(!out.includes(s), `${s} left in output`);
  });
}

test('applies the EXIF orientation before dropping it', async () => {
  const out = await stripImageMetadata(await phonePhoto('jpeg'), 'image/jpeg');
  const { width, height } = await sharp(out).metadata();
  assert.deepEqual([width, height], [2, 4]);
});

test('rejects bytes that only look like an image', async () => {
  const fake = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 1)]);
  await assert.rejects(stripImageMetadata(fake, 'image/jpeg'));
});
