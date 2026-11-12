import { AppError } from '../shared/contracts/error-contracts.js';
/** Bounded per-instance protection. A distributed/global quota belongs to the deployment gateway. */
export function createRateLimit(now = Date.now, trustVercel = process.env.VERCEL === '1') {
  const entries = new Map<string, { count: number; until: number }>();
  return (request: Request): void => {
    let path: string;
    try {
      path = new URL(request.url).pathname;
    } catch {
      path = new URL(request.url, 'http://localhost:3000').pathname;
    }
    const max =
      request.method === 'POST' && /^\/api\/v1\/auth\/(challenge|callback)$/.test(path)
        ? 20
        : request.method === 'POST' && path === '/api/v1/items/images'
          ? 20
          : undefined;
    if (!max) return;
    // Vercel overwrites this header. Never trust client forwarding headers on self-hosted/local servers.
    const peer = trustVercel
      ? (request.headers.get('x-vercel-forwarded-for') ?? 'unknown')
      : 'local';
    const key = `${path}:${peer.slice(0, 128)}`;
    const time = now();
    const existing = entries.get(key);
    if (existing && existing.until > time) {
      if (++existing.count > max)
        throw new AppError(429, 'RATE_LIMITED', 'Demasiadas solicitudes.');
      return;
    }
    if (entries.size >= 5000) {
      for (const [key, value] of entries) if (value.until <= time) entries.delete(key);
      if (entries.size >= 5000) throw new AppError(429, 'RATE_LIMITED', 'Demasiadas solicitudes.');
    }
    entries.set(key, { count: 1, until: time + 60000 });
  };
}
