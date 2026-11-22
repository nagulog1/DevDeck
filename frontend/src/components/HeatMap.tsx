import { useMemo, useState } from 'react';
import type { Stat } from '../api';

type Source = 'all' | 'github' | 'leetcode';
const LEVELS = [0.08, 0.28, 0.5, 0.75, 1];
const level = (n: number) => (n <= 0 ? 0 : n < 3 ? 1 : n < 6 ? 2 : n < 10 ? 3 : 4);

function calendarOf(stats: Stat[], source: Source): Record<string, number> {
  const out: Record<string, number> = {};
  for (const s of stats) {
    if (source !== 'all' && s.platform !== source) continue;
    for (const [day, n] of Object.entries((s.data?.calendar ?? {}) as Record<string, number>)) out[day] = (out[day] ?? 0) + n;
  }
  return out;
}

export default function HeatMap({ stats }: { stats: Stat[] }) {
  const thisYear = new Date().getUTCFullYear();
  const [source, setSource] = useState<Source>('all');
  const [year, setYear] = useState(thisYear);

  const { cells, total } = useMemo(() => {
    const cal = calendarOf(stats, source);
    const start = new Date(Date.UTC(year, 0, 1));
    const cells: { key: string; n: number | null }[] = [];
    for (let i = 0; i < start.getUTCDay(); i++) cells.push({ key: `pad${i}`, n: null });
    let total = 0;
    for (let d = new Date(start); d.getUTCFullYear() === year; d.setUTCDate(d.getUTCDate() + 1)) {
      const key = d.toISOString().slice(0, 10);
      const n = cal[key] ?? 0;
      total += n;
      cells.push({ key, n });
    }
    return { cells, total };
  }, [stats, source, year]);

  if (!stats.some((s) => s.data?.calendar)) return null;

  return (
    <section className="heat">
      <div className="heat-head">
        <h2 className="display">Activity</h2>
        <div className="heat-controls">
          <select aria-label="Activity source" value={source} onChange={(e) => setSource(e.target.value as Source)}>
            <option value="all">All</option>
            <option value="github">GitHub</option>
            <option value="leetcode">LeetCode</option>
          </select>
          <select aria-label="Year" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {[thisYear, thisYear - 1, thisYear - 2].map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>
      <div className="heat-scroll">
        <div className="heat-grid" role="img" aria-label={`${total} contributions in ${year}`}>
          {cells.map((c) => c.n === null
            ? <span key={c.key} className="heat-cell pad" />
            : <span key={c.key} className="heat-cell" title={`${c.key}: ${c.n}`} style={{ opacity: LEVELS[level(c.n)] }} />)}
        </div>
      </div>
      <div className="label">{total} contributions in {year}</div>
    </section>
  );
}
