import { Link } from 'react-router-dom';

export default function Logo({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="logo" aria-label="devdeck home">
      <span className="logo-dot" aria-hidden="true" />
      devdeck
    </Link>
  );
}
