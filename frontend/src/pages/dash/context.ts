import type { FormEvent } from 'react';
import { useOutletContext } from 'react-router-dom';
import type { ImageKind, ProfileInput, User } from '../../api';

/** Whether the user has a profile picture / banner (uploaded or stock), and a version to reload them by. */
export interface DashMedia { avatar: boolean; banner: boolean; v: number | string }

// State shared by every dashboard page; it lives in the layout so it survives moving between pages.
export interface DashCtx {
  user: User;
  form: ProfileInput;
  set: (k: keyof ProfileInput) => (v: string) => void;
  name: string;
  setName: (v: string) => void;
  hasProfile: boolean;
  busy: boolean;
  save: (e: FormEvent) => void;
  sync: () => void;
  setMsg: (m: string) => void;
  media: DashMedia;
  onMediaChange: (kind: ImageKind, has: boolean) => void;
}

export const useDash = () => useOutletContext<DashCtx>();
