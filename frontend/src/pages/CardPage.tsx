import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toPng } from 'html-to-image';
import { api, CardData } from '../api';
import { useCached } from '../cache';
import CardView from '../components/CardView';
import Logo from '../components/Logo';
import Heatmap from '../components/Heatmap';
import { CardSkeleton } from '../components/Skeleton';
import { useTilt } from '../motion';

export default function CardPage() {
  const { username = '' } = useParams();
  // Shows the card from the last visit at once and refreshes it quietly. Only public cards are kept.
  const { data, error } = useCached<CardData>(`card:${username}`, () => api.card(username), { keep: (d) => d.profile.is_public });
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // The card deals itself in when it first loads. The class comes off once that is over, so the
  // downloaded PNG never catches the card half way through its entrance.
  const [entering, setEntering] = useState(true);
  useEffect(() => {
    if (!data) return;
    setEntering(true);
    const t = setTimeout(() => setEntering(false), 1600);
    return () => clearTimeout(t);
  }, [username, !!data]); // once per card, not again when a background refresh brings new numbers

  const contest = data?.stats.find((s) => s.platform === 'leetcode')?.data?.contest;
  const contributions = data?.stats.find((s) => s.platform === 'github')?.data?.contributions;

  useTilt(ref, 5, [data]);

  const download = async () => {
    if (!ref.current) return;
    setEntering(false);
    ref.current.parentElement?.classList.remove('card-enter');
    ref.current.classList.remove('tilting');
    ref.current.style.transform = '';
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
        {!data && !error && <CardSkeleton />}
        {data && (
          <>
            {!data.profile.is_public && (
              <p className="notice private-note" role="status">Only you can see this card: your profile is private. Change it in Dashboard → Account.</p>
            )}
            <div className={entering ? 'card-enter' : undefined}><CardView ref={ref} data={data} /></div>
            <div className="actions">
              <Link className="btn btn-dark" to={`/p/${encodeURIComponent(username)}`}>View portfolio</Link>
              <button className="btn btn-ghost" onClick={download}>Download PNG</button>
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
          </>
        )}
      </main>
    </div>
  );
}
