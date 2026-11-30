import { Link } from 'react-router-dom';

// The devdeck mark: a terminal card in front of a tilted orange card.
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="20" y="3" width="35" height="44" rx="6" transform="rotate(12 37 25)" fill="var(--accent)" />
      <rect x="3" y="17" width="35" height="44" rx="6" fill="var(--ink)" />
      <path d="M11 32l7 6-7 6" fill="none" stroke="var(--ticket)" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M22 45h8" fill="none" stroke="var(--ticket)" strokeWidth="3.6" strokeLinecap="round" />
    </svg>
  );
}

export default function Logo({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="logo" aria-label="devdeck home">
      <LogoMark />
      <span className="logo-word">devdeck</span>
    </Link>
  );
}
