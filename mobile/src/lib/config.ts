// Where the existing DevDeck backend and website live. Set these in mobile/.env (see .env.example).
// On a phone, "localhost" is the phone itself: use your computer's LAN address, e.g. http://192.168.1.20:8080.
const trim = (s: string) => s.replace(/\/+$/, '');

export const API_URL = trim(process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080');
// Public website, used for the links people share (card, portfolio, share preview).
export const WEB_URL = trim(process.env.EXPO_PUBLIC_WEB_URL ?? 'http://localhost:5173');

// `bust` is a version (avatarVersion / bannerVersion from the API, or a timestamp after an upload) so a new picture isn't hidden by the cache.
export const imageUrl = (username: string, kind: 'avatar' | 'banner', bust?: number | string | null) =>
  `${API_URL}/api/u/${encodeURIComponent(username)}/image/${kind}${bust ? `?v=${encodeURIComponent(String(bust))}` : ''}`;
export const resumeUrl = (username: string) => `${API_URL}/api/u/${encodeURIComponent(username)}/resume`;
export const cardLink = (username: string) => `${WEB_URL}/u/${encodeURIComponent(username)}`;
export const portfolioLink = (username: string) => `${WEB_URL}/p/${encodeURIComponent(username)}`;
// Same share link as the web's "Copy share link": crawlers get the Open Graph preview image.
export const shareLink = (username: string) => `${WEB_URL}/api/share/${encodeURIComponent(username)}`;
