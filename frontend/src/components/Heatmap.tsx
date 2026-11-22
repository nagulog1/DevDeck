// GitHub-style contribution grid: columns are weeks, rows are weekdays.
export default function Heatmap({ startDate, counts, total }: { startDate: string; counts: number[]; total: number }) {
  const offset = new Date(startDate + 'T00:00:00Z').getUTCDay(); // weekday of the first day (0 = Sunday)
  const cells = [...Array(offset).fill(-1), ...counts];
  const weeks = Math.ceil(cells.length / 7);
  const max = Math.max(1, ...counts);
  const level = (c: number) => (c <= 0 ? 0 : Math.min(4, Math.ceil((c / max) * 4)));
  const SHADES = ['#e7e4de', '#c9c6bf', '#9a978f', '#55534e', '#111111'];
  const S = 11, G = 3;
  return (
    <figure className="heatmap">
      <figcaption className="label">{total} contributions in the last year</figcaption>
      <svg width={weeks * (S + G)} height={7 * (S + G)} role="img" aria-label={`${total} GitHub contributions in the last year`}>
        {cells.map((c, i) => c < 0 ? null : (
          <rect key={i} x={Math.floor(i / 7) * (S + G)} y={(i % 7) * (S + G)} width={S} height={S} rx={2} fill={SHADES[level(c)]}>
            <title>{`${c} contributions`}</title>
          </rect>
        ))}
      </svg>
    </figure>
  );
}
