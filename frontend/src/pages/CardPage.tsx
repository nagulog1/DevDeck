import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toPng } from 'html-to-image';
import { api, CardData } from '../api';
import CardView from '../components/CardView';
import Logo from '../components/Logo';
import Heatmap from '../components/Heatmap';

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

  const contest = data?.stats.find((s) => s.platform === 'leetcode')?.data?.contest;
  const contributions = data?.stats.find((s) => s.platform === 'github')?.data?.contributions;

  const download = async () => {
    if (!ref.current) return;
    const url = await toPng(ref.current, { pixelRatio: 2, cacheBust: true });
    const a = document.createElement('a');
    a.href = url; a.download = `devdeck-${username}.png`; a.click();
  };
  const [sharedCopied, setSharedCopied] = useState(false);
  const copyShare = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}/api/share/${encodeURIComponent(username)}`);
    setSharedCopied(true); setTimeout(() => setSharedCopied(false), 1500);
  };
  const copy = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true); setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="shell">
      <header className="nav">
        <Logo />
        <Link className="btn btn-dark" to="/login">Make your card</Link>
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
              <button className="btn btn-ghost" onClick={copyShare}>{sharedCopied ? 'Copied' : 'Copy share link'}</button>
              {data.hasResume && (
                <a className="btn btn-ghost" href={`/api/u/${encodeURIComponent(username)}/resume`} target="_blank" rel="noopener noreferrer">View resume</a>
              )}
            </div>
            {contest && (
              <p className="mono muted">
                LeetCode contests: rating {contest.rating} · {contest.attended} attended
                {contest.topPercentage != null ? ` · top ${Number(contest.topPercentage).toFixed(1)}%` : ''}
              </p>
            )}
            {data.badges.length > 0 && (
              <div className="badges">{data.badges.map((b) => <span key={b.id} className="badge mono">{b.label}</span>)}</div>
            )}
            {contributions && <Heatmap startDate={contributions.startDate} counts={contributions.counts} total={contributions.total} />}
            {data.projects.length > 0 && (
              <section className="work">
                <h2 className="display">Selected work</h2>
                {data.projects.map((p, i) => (
                  <a key={p.id} className="work-row" href={p.url ?? undefined}>
                    <span className="label">{String(i + 1).padStart(2, '0')}</span>
                    <span><span className="display work-title">{p.title}</span><br /><span className="muted">{p.description}</span>
                      {p.features?.length > 0 && <ul className="work-features">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>}</span>
                  </a>
                ))}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
