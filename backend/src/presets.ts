import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export type ImageKind = 'avatar' | 'banner';

// backend/src (dev) and backend/dist (built) are both one level below backend/, where presets/ lives.
export const PRESET_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'presets');

function list(kind: ImageKind): string[] {
  try {
    return fs.readdirSync(path.join(PRESET_DIR, kind)).filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5)).sort();
  } catch { return []; }
}

/** The stock images users can choose from, read once at startup (they ship with the code). */
export const PRESETS: Record<ImageKind, string[]> = { avatar: list('avatar'), banner: list('banner') };

export const isPreset = (kind: ImageKind, id: unknown): id is string => typeof id === 'string' && PRESETS[kind].includes(id);

/** Absolute file path of a preset, or null when the id is not one of ours (never trusts the id as a path). */
export const presetFile = (kind: ImageKind, id: unknown) => (isPreset(kind, id) ? path.join(PRESET_DIR, kind, `${id}.webp`) : null);
