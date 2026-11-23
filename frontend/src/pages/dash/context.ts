import type { FormEvent } from 'react';
import { useOutletContext } from 'react-router-dom';
import type { ProfileInput, User } from '../../api';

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
}

export const useDash = () => useOutletContext<DashCtx>();
