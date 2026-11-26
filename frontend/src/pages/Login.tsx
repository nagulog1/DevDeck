import { useSearchParams } from 'react-router-dom';
import Logo from '../components/Logo';

const ERRORS: Record<string, string> = {
  unavailable: 'Google sign-in is not set up on this server yet.',
};

export default function Login() {
  const [params] = useSearchParams();
  const error = params.get('error');
  return (
    <main className="login">
      <section className="login-brand">
        <Logo />
        <h1 className="display login-title">One card for everything you have shipped.</h1>
        <div className="label">Your stats, one link</div>
      </section>
      <section className="login-panel">
        <div className="label">Sign in</div>
        <h2 className="display">Welcome back.</h2>
        {error && (
          <p className="notice" role="alert">{ERRORS[error] ?? 'Sign-in did not finish. Please try again.'}</p>
        )}
        <p>We only read your name, email and photo. Your stats come from public profiles.</p>
        <a className="btn btn-light" href="/api/auth/google">Continue with Google</a>
      </section>
    </main>
  );
}
