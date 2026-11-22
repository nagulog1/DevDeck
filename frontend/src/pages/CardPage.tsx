import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toPng } from 'html-to-image';
import { api, CardData } from '../api';
import CardView from '../components/CardView';
import Logo from '../components/Logo';
import HeatMap from '../components/HeatMap';
import ThemeToggle from '../components/ThemeToggle';

export default function CardPage() {
  const { username = '' } = useParams();
  const [data, setData] = useState<CardData | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setData(null); setError('');
    api.card(username).then(setData).catch((e) => setError(e.message));
  }, [username]);

  const download = async () => {
    if (!ref.current) return;
    const url = await toPng(ref.current, { pixelRatio: 2, cacheBust: true });
    const a = document.createElement('a');
    a.href = url; a.download = `devdeck-${username}.png`; a.click();
  };
  const copy = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true); setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="shell">
      <header className="nav">
        <Logo />
        <div className="actions">
          <ThemeToggle />
          <Link className="btn btn-dark" to="/login">Make your card</Link>
        </div>
      </header>
      <main className="stage">
        {error && <div className="label">{error}</div>}
        {!data && !error && <div className="label">Loading</div>}
        {data && (
          <>
            <CardView ref={ref} data={data} />
            <div className="actions">
              <button className="btn btn-dark" onClick={download}>Download PNG</button>
              <button className="btn btn-ghost" onClick={copy}>{copied ? 'Copied' : 'Copy link'}</button>
            </div>
            <HeatMap stats={data.stats} />
            {data.projects.length > 0 && (
              <section className="work">
                <h2 className="display">Selected work</h2>
                {data.projects.map((p, i) => (
                  <a key={p.id} className="work-row" href={p.url ?? undefined}>
                    <span className="label">{String(i + 1).padStart(2, '0')}</span>
                    <span><span className="display work-title">{p.title}</span><br /><span className="muted">{p.description}</span></span>
                  </a>
                ))}
              </section>
            )}
            {data.badges.length > 0 && (
              <section className="badges">
                <span className="label">Badges</span>
                {data.badges.map((b) => <span key={b.id} className="badge">{b.label}</span>)}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
