import { Link } from 'react-router-dom';
import type { User } from '../api';
import Logo, { LogoMark } from '../components/Logo';
import { useRef } from 'react';
import type React from 'react';
import { useCountUp, useReveal, useTilt } from '../motion';

const BARS = [3, 1, 2, 5, 1, 3, 2, 1, 4, 2, 1, 1, 3, 5, 2, 1, 3, 2, 4, 1, 2, 3];

// Every feature listed here exists in the app today (see README and backend/src/routes).
const FEATURES = [
  { n: '01', title: 'Live coding stats', text: 'Link GitHub, LeetCode and Codeforces. Repos, stars, problems solved and your rating show up on your card from public profiles.' },
  { n: '02', title: 'Portfolio from your resume', text: 'Upload a resume PDF. Skills, experience, education and projects are filled in for you, copied as written, never made up.' },
  { n: '03', title: 'Projects from your READMEs', text: 'Link a GitHub repo and its key features are pulled from the README. Edit them by hand whenever you like.' },
  { n: '04', title: 'Contribution heatmap and badges', text: 'Your GitHub contribution calendar, LeetCode contest rating and badges sit right under your card.' },
  { n: '05', title: 'Share it anywhere', text: 'One link for your card, one for your portfolio. Download the card as a PNG, or copy a share link with a preview image.' },
  { n: '06', title: 'Make it yours', text: 'Add a profile photo and banner, choose the name shown on your card, and choose who can see your profile and resume.' },
  { n: '07', title: 'Get discovered', text: 'Public cards are listed in Explore, a searchable directory of developers by name, username or headline.' },
  { n: '08', title: 'Always up to date', text: 'Stats sync again in the background every hour, or right away when you press Sync now.' },
];

// Floating shapes (demo #9) behind the hero. Fixed positions, kept to the edges and the gap around
// the sample card so none sits under the headline. Purely decorative, hidden from screen readers.
const SHAPES = [
  { k: 'dot', x: 46, y: 6, s: 18, d: 7, dx: 18, dy: 22, r: 0 },
  { k: 'ring', x: 92, y: 4, s: 46, d: 9, dx: -20, dy: 26, r: 40 },
  { k: 'square', x: 97, y: 52, s: 26, d: 8, dx: -16, dy: -22, r: 70 },
  { k: 'dot', x: 88, y: 92, s: 12, d: 6, dx: 14, dy: -18, r: 0 },
  { k: 'ring', x: 44, y: 90, s: 30, d: 10, dx: 22, dy: -14, r: -30 },
  { k: 'square', x: 2, y: 94, s: 20, d: 7.5, dx: 18, dy: -20, r: -60 },
  { k: 'dot', x: 52, y: 48, s: 10, d: 5.5, dx: -10, dy: 16, r: 0 },
];

const STEPS = [
  { title: 'Sign in with Google', text: 'We only read your name, email and photo.' },
  { title: 'Add your resume and accounts', text: 'Upload a PDF, then link GitHub, LeetCode and Codeforces.' },
  { title: 'Share your link', text: 'Send devdeck.app/you to recruiters, or post it with its preview image.' },
];

// The final number sits invisibly underneath the counting one, so the stat keeps its finished width
// the whole time. Without it, 986 becoming 1068 widened the column and the stats row re-wrapped
// on every frame, which made the card jump.
function CountUp({ to, delay }: { to: number; delay: number }) {
  const value = useCountUp(to, 1400, delay);
  return (
    <span className="countup">
      <span className="countup-final" aria-hidden="true">{to}</span>
      <span className="countup-live">{value}</span>
    </span>
  );
}

function SampleCard() {
  const stats = [
    { n: 42, label: 'GitHub repos', sub: '318 stars' },
    { n: 512, label: 'LeetCode solved', sub: '260 medium, 48 hard' },
    { n: 1874, label: 'Codeforces rating', sub: 'expert' },
  ];
  const ref = useRef<HTMLDivElement>(null);
  useTilt(ref, 7);
  return (
    <div ref={ref} className="ticket landing-card" aria-label="Example devdeck card">
      <div className="ticket-main">
        <div className="ticket-top"><span className="label ink">Devdeck pass</span><span className="label">@samrivera</span></div>
        <div className="ticket-id">
          <div className="display landing-card-name">Sam Rivera</div>
          <div className="mono">Full stack developer · TypeScript, Go</div>
        </div>
        <div className="ticket-stats">
          {stats.map((s, i) => (
            <div className="stat" key={s.label}>
              <div className="display landing-stat-n"><CountUp to={s.n} delay={500 + i * 120} /></div>
              <div className="label">{s.label}</div>
              <div className="mono stat-sub">{s.sub}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="perforation" aria-hidden="true" />
      <div className="ticket-stub landing-stub">
        <div className="avatar display" aria-hidden="true">SR</div>
        <div className="barcode" aria-hidden="true">{BARS.map((w, i) => <span key={i} style={{ width: w }} />)}</div>
        <div>
          <div className="label">Profile</div>
          <div className="mono ink">devdeck.app/samrivera</div>
        </div>
      </div>
    </div>
  );
}

export default function Landing({ user }: { user: User | null }) {
  useReveal('.landing-section-head, .landing-feature, .landing-step, .landing-cta, .landing-foot');
  const primary = user
    ? <Link className="btn btn-dark" to="/dashboard">Go to dashboard</Link>
    : <Link className="btn btn-dark" to="/login">Make your card</Link>;

  return (
    <div className="shell landing">
      <header className="nav">
        <Logo />
        <nav className="landing-nav" aria-label="Main">
          <a className="side-item" href="#features">Features</a>
          <a className="side-item" href="#how">How it works</a>
          <Link className="side-item" to="/explore">Explore</Link>
          {primary}
        </nav>
      </header>

      <main>
        <section className="landing-hero">
          <div className="landing-float" aria-hidden="true">
            {SHAPES.map((f, i) => (
              <span key={i} className={`float float-${f.k}`} style={{
                left: `${f.x}%`, top: `${f.y}%`, width: f.s, height: f.s,
                '--d': `${f.d}s`, '--dx': `${f.dx}px`, '--dy': `${f.dy}px`, '--r': `${f.r}deg`,
              } as React.CSSProperties} />
            ))}
          </div>
          <div className="landing-hero-text">
            <div className="label">Developer portfolio card</div>
            <h1 className="display landing-title">One card for everything you have shipped.</h1>
            <p className="landing-lede">
              DevDeck turns your GitHub, LeetCode and Codeforces stats, your resume and your projects
              into one card and one portfolio page you can share with a single link.
            </p>
            <div className="actions">
              {primary}
              <Link className="btn" to="/explore">Explore developers</Link>
            </div>
          </div>
          <SampleCard />
          <p className="label landing-caption">Example card. Yours fills in from your own accounts.</p>
        </section>

        <section id="features" className="landing-section">
          <div className="landing-section-head">
            <div className="label">Features</div>
            <h2 className="display landing-h2">Built from the work you already did.</h2>
          </div>
          <div className="landing-features">
            {FEATURES.map((f) => (
              <article key={f.n} className="landing-feature">
                <div className="label landing-num">{f.n}</div>
                <h3 className="display landing-h3">{f.title}</h3>
                <p className="muted">{f.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="how" className="landing-section">
          <div className="landing-section-head">
            <div className="label">How it works</div>
            <h2 className="display landing-h2">Ready in three steps.</h2>
          </div>
          <ol className="landing-steps">
            {STEPS.map((s, i) => (
              <li key={s.title} className="landing-step">
                <span className="display landing-step-n">{i + 1}</span>
                <div>
                  <h3 className="display landing-h3">{s.title}</h3>
                  <p className="muted">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="landing-cta">
          <LogoMark size={56} />
          <h2 className="display landing-h2">Your stats, one link.</h2>
          <p>We read public stats only, and just your name, email and photo from Google.</p>
          {user
            ? <Link className="btn btn-light" to="/dashboard">Go to dashboard</Link>
            : <a className="btn btn-light" href="/api/auth/google">Continue with Google</a>}
        </section>
      </main>

      <footer className="landing-foot">
        <Logo />
        <span className="label">Built for developers who ship</span>
      </footer>
    </div>
  );
}
