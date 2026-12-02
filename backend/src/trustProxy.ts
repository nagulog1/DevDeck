import type { Request, RequestHandler } from 'express';

/**
 * Cloudflare's published edge ranges (https://www.cloudflare.com/ips/). Render's edge sits on Cloudflare,
 * so these appear in X-Forwarded-For between the visitor and Render's own load balancer.
 */
export const CLOUDFLARE_RANGES = [
  '173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22', '141.101.64.0/18', '108.162.192.0/18',
  '190.93.240.0/20', '188.114.96.0/20', '197.234.240.0/22', '198.41.128.0/17', '162.158.0.0/15', '104.16.0.0/13',
  '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
  '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32', '2405:8100::/32', '2a06:98c0::/29', '2c0f:f248::/32',
];

/**
 * Which proxies Express may believe about the visitor's address (the `trust proxy` setting).
 *
 * Rate limits key on req.ip, so it has to be the visitor, not a proxy. A fixed hop count is fragile: the
 * number of proxies in front of a Render service isn't documented, and a count that is one too low makes
 * every visitor share a proxy's address (one rate-limit bucket for everyone), while one too high lets a
 * visitor pick their own address by sending X-Forwarded-For. Instead, trust addresses that can only be
 * infrastructure: private networks (Render's load balancer) and Cloudflare's edge. req.ip is then the
 * right-most address in the chain that is neither, which is the visitor however many hops there are.
 *
 * TRUST_PROXY overrides this: a hop count ("2"), or a comma-separated list of addresses/ranges.
 */
export function trustProxySetting(env: NodeJS.ProcessEnv = process.env): number | string[] {
  const v = env.TRUST_PROXY?.trim();
  if (v && /^\d+$/.test(v)) return Number(v);
  if (v) return v.split(',').map((s) => s.trim()).filter(Boolean);
  return ['loopback', 'linklocal', 'uniquelocal', '100.64.0.0/10', ...CLOUDFLARE_RANGES];
}

/**
 * Logs how the first few API requests after a start arrived, without any visitor address, so the setting can
 * be checked in Render's logs. A warning means req.ip is still an infrastructure address.
 */
export function logProxyChain(count = 5): RequestHandler {
  let left = count;
  return (req: Request, _res, next) => {
    if (left > 0 && req.path !== '/health') {
      left--;
      const xff = String(req.headers['x-forwarded-for'] ?? '').split(',').map((s) => s.trim()).filter(Boolean);
      // Express's compiled form of the setting: true for an address it treats as a proxy.
      const isTrusted = req.app.get('trust proxy fn') as (addr: string, i: number) => boolean;
      const ipIsInfra = Array.isArray(req.app.get('trust proxy')) && isTrusted(req.ip ?? '', 0);
      const msg = `[proxy] x-forwarded-for entries=${xff.length} from=${req.socket.remoteAddress} cf-connecting-ip=${req.headers['cf-connecting-ip'] ? 'yes' : 'no'}`
        + ` req.ip=${ipIsInfra ? 'INFRASTRUCTURE ADDRESS (rate limits are shared)' : 'visitor'}`;
      (ipIsInfra ? console.warn : console.log)(msg);
    }
    next();
  };
}
