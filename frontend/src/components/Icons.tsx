// Line icons for the dashboard sidebar: 24px grid, 1.75 stroke, drawn in the current text colour.
const paths = {
  overview: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
  account: <><circle cx="12" cy="8.5" r="4" /><path d="M4.5 20.5c1.2-3.8 4-5.5 7.5-5.5s6.3 1.7 7.5 5.5" /></>,
  resume: <><path d="M6 2.75h8.5L19 7.25V20a1.25 1.25 0 0 1-1.25 1.25H6A1.25 1.25 0 0 1 4.75 20V4A1.25 1.25 0 0 1 6 2.75z" /><path d="M14 3v4.5h4.5M8.5 12.5h7M8.5 16.5h5" /></>,
  connections: <><path d="M10 14a4 4 0 0 0 5.66 0l3.17-3.17a4 4 0 0 0-5.66-5.66L11.6 6.74" /><path d="M14 10a4 4 0 0 0-5.66 0l-3.17 3.17a4 4 0 0 0 5.66 5.66l1.57-1.57" /></>,
  projects: <><path d="M3.5 7A1.5 1.5 0 0 1 5 5.5h4.2l2 2.2H19A1.5 1.5 0 0 1 20.5 9.2V18a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18z" /></>,
  portfolio: <><rect x="3.5" y="4" width="17" height="16" rx="2" /><path d="M3.5 9h17M8 13h8M8 16.5h5" /></>,
  card: <><path d="M3.5 7.5A2 2 0 0 1 5.5 5.5h13a2 2 0 0 1 2 2V10a2 2 0 0 0 0 4v2.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V14a2 2 0 0 0 0-4z" /><path d="M14.5 6v12" strokeDasharray="1.5 2" /></>,
  explore: <><circle cx="12" cy="12" r="8.5" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></>,
  logout: <><path d="M14 4.5h4A1.5 1.5 0 0 1 19.5 6v12a1.5 1.5 0 0 1-1.5 1.5h-4" /><path d="M10 8l-4 4 4 4M6 12h9" /></>,
  collapse: <><rect x="3.5" y="4" width="17" height="16" rx="2.5" /><path d="M9 4v16M15.5 9.5L13 12l2.5 2.5" /></>,
  expand: <><rect x="3.5" y="4" width="17" height="16" rx="2.5" /><path d="M9 4v16M13 9.5l2.5 2.5-2.5 2.5" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
};
export type IconName = keyof typeof paths;

export default function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {paths[name]}
    </svg>
  );
}
