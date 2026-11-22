import Logo from '../components/Logo';

export default function Login() {
  return (
    <main className="login">
      <section className="login-brand">
        <Logo to="/login" />
        <h1 className="display login-title">One card for everything you have shipped.</h1>
        <div className="label">Your stats, one link</div>
      </section>
      <section className="login-panel">
        <div className="label">Sign in</div>
        <h2 className="display">Welcome back.</h2>
        <p>We only read your name, email and photo. Your stats come from public profiles.</p>
        <a className="btn btn-light" href="/api/auth/google">Continue with Google</a>
      </section>
    </main>
  );
}
