import sharp from 'sharp';

// Uploads are small and rare; don't keep decoded images around on a small instance.
sharp.cache(false);

/** Larger than any real profile photo or banner, small enough that a crafted image can't exhaust memory. */
const MAX_PIXELS = 50_000_000;

export type ImageMime = 'image/png' | 'image/jpeg' | 'image/webp';

/**
 * Re-encode an uploaded image so that none of its metadata is published: EXIF (GPS position, camera,
 * time taken), XMP, IPTC and comments are all dropped. The EXIF orientation is applied to the pixels first,
 * so phone photos still appear the right way up. Throws if the bytes are not a decodable image.
 */
export async function stripImageMetadata(input: Buffer, mime: ImageMime): Promise<Buffer> {
  const img = sharp(input, { limitInputPixels: MAX_PIXELS, animated: mime === 'image/webp', failOn: 'error' }).rotate();
  switch (mime) {
    case 'image/jpeg': return img.jpeg({ quality: 90, mozjpeg: true }).toBuffer();
    case 'image/png': return img.png({ compressionLevel: 9 }).toBuffer();
    case 'image/webp': return img.webp({ quality: 90 }).toBuffer();
  }
}
