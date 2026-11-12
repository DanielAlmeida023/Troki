import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import pg from 'pg';
import { createHash, randomBytes, randomUUID } from 'node:crypto';

const RAILWAY_BACKEND = 'https://troki-production.up.railway.app';
const DATABASE_URL =
  process.env.DATABASE_URL ||
  'postgresql://postgres.idihgpdzjhtyixjcniwz:MaxSecurity_023_TRoki@aws-0-us-east-2.pooler.supabase.com:5432/postgres';

const pool = new pg.Pool({
  connectionString: DATABASE_URL.replace(/\?sslmode=require$/, ''),
  ssl: { rejectUnauthorized: false },
  max: 4,
});

const hashSecret = (value: string): string =>
  createHash('sha256').update(value).digest('hex');

function computeLedgerHash(params: {
  id: string;
  walletId: string;
  transactionType: string;
  amount: number;
  balanceAfter: number;
  referenceId: string;
  previousHash: string;
  timestamp: string;
}): string {
  const payload = `${params.id}|${params.walletId}|${params.transactionType}|${params.amount}|${params.balanceAfter}|${params.referenceId}|${params.previousHash}|${params.timestamp}`;
  return createHash('sha256').update(payload).digest('hex');
}

function institutionalAuthPlugin() {
  const middleware = async (req: any, res: any, next: any) => {
    if (req.url?.startsWith('/api/v1/users/names') && req.method === 'GET') {
      try {
        const urlObj = new URL(req.url, 'http://localhost');
        const ids = (urlObj.searchParams.get('ids') || '')
          .split(',')
          .map((s) => s.trim())
          .filter((s) => /^[0-9a-f-]{36}$/i.test(s));
        if (ids.length === 0) {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ users: {} }));
          return;
        }
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          await client.query("SELECT set_config('app.system', 'true', true)");
          const result = await client.query<{ id: string; full_name: string; email: string }>(
            'SELECT id, full_name, email FROM users WHERE id = ANY($1::uuid[])',
            [ids],
          );
          await client.query('COMMIT');
          const map: Record<string, { fullName: string; email: string }> = {};
          for (const row of result.rows) {
            map[row.id] = { fullName: row.full_name, email: row.email };
          }
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ users: map }));
          return;
        } finally {
          client.release();
        }
      } catch {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ users: {} }));
        return;
      }
    }
    if (req.url === '/api/v1/auth/institutional' && req.method === 'POST') {
      try {
        const chunks: Buffer[] = [];
        for await (const chunk of req) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        }
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        const email = String(body.email || '').trim().toLowerCase();
        const rawName = String(body.fullName || '').trim();

        if (!/^[^@]+@pucp\.edu\.pe$/.test(email)) {
          res.statusCode = 422;
          res.setHeader('Content-Type', 'application/problem+json');
          res.end(
            JSON.stringify({
              status: 422,
              code: 'INVALID_INSTITUTIONAL_EMAIL',
              detail: 'Debes ingresar un correo institucional válido con dominio @pucp.edu.pe.',
            }),
          );
          return;
        }

        const localPart = email.split('@')[0]!;
        const formattedDefaultName = localPart
          .split(/[._-]+/)
          .filter(Boolean)
          .map((w) => w.toUpperCase())
          .join(' ');
        const fullName = (rawName || formattedDefaultName || 'ESTUDIANTE PUCP').toUpperCase();
        const isFreshman = Boolean(body.isFreshman) || /^a?202[56]/.test(localPart);
        const googleSub = `pucp-oidc-${localPart}`;
        const token = randomBytes(32).toString('base64url');
        const now = new Date();
        const expiresAt = new Date(now.getTime() + 7 * 86400000);

        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          await client.query("SELECT set_config('app.system', 'true', true)");

          const userRes = await client.query(
            `INSERT INTO users(google_sub, email, full_name, is_freshman, role, created_at, updated_at)
             VALUES($1, $2, $3, $4, 'ROLE_STUDENT', $5, $5)
             ON CONFLICT(email) DO UPDATE
               SET full_name = CASE WHEN length($3) > 2 THEN $3 ELSE users.full_name END,
                   updated_at = $5
             RETURNING id, email, full_name, is_freshman, role`,
            [googleSub, email, fullName, isFreshman, now],
          );
          const user = userRes.rows[0]!;

          const walletId = randomUUID();
          const nowIso = now.toISOString();
          const insertedWallet = await client.query(
            `INSERT INTO wallets (id, user_id, balance_available, balance_locked, seed_claimed, created_at, updated_at)
             VALUES ($1, $2, 50, 0, true, $3, $3)
             ON CONFLICT (user_id) DO NOTHING
             RETURNING id`,
            [walletId, user.id, nowIso],
          );

          if (insertedWallet.rowCount === 1) {
            const entryId = randomUUID();
            const currentHash = computeLedgerHash({
              id: entryId,
              walletId,
              transactionType: 'SEED_BONUS',
              amount: 50,
              balanceAfter: 50,
              referenceId: 'INITIAL_REGISTRATION_SEED',
              previousHash: 'GENESIS',
              timestamp: nowIso,
            });
            await client.query(
              `INSERT INTO ledger_entries (id, wallet_id, transaction_type, amount, balance_after, reference_id, previous_hash, current_hash, created_at)
               VALUES ($1, $2, 'SEED_BONUS', 50, 50, 'INITIAL_REGISTRATION_SEED', 'GENESIS', $3, $4)`,
              [entryId, walletId, currentHash, nowIso],
            );
          }

          await client.query(
            `INSERT INTO sessions(token_hash, user_id, expires_at, created_at)
             VALUES($1, $2, $3, $4)`,
            [hashSecret(token), user.id, expiresAt, now],
          );

          await client.query('COMMIT');

          const csrfToken = hashSecret(`csrf:${token}`);
          const isHttps =
            req.headers['x-forwarded-proto'] === 'https' ||
            (req.headers.referer && String(req.headers.referer).startsWith('https://'));

          const cookieParts = [
            `troki_session=${token}`,
            'Path=/',
            'HttpOnly',
            'SameSite=Lax',
            `Expires=${expiresAt.toUTCString()}`,
          ];
          if (isHttps) cookieParts.push('Secure');

          res.statusCode = 200;
          res.setHeader('Set-Cookie', cookieParts.join('; '));
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({
              user,
              csrfToken,
              expiresAt: expiresAt.toISOString(),
            }),
          );
          return;
        } catch (dbErr) {
          await client.query('ROLLBACK');
          throw dbErr;
        } finally {
          client.release();
        }
      } catch (err: any) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/problem+json');
        res.end(
          JSON.stringify({
            status: 500,
            code: 'AUTH_ERROR',
            detail: err?.message || 'Error al registrar sesión institucional en PostgreSQL.',
          }),
        );
        return;
      }
    }
    next();
  };

  return {
    name: 'troki-institutional-auth',
    configureServer(server: any) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server: any) {
      server.middlewares.use(middleware);
    },
  };
}

const proxyConfig = {
  '/api': {
    target: RAILWAY_BACKEND,
    changeOrigin: true,
    secure: true,
    headers: {
      origin: RAILWAY_BACKEND,
    },
    cookieDomainRewrite: '',
    configure: (proxy: any) => {
      proxy.on('proxyReq', (proxyReq: any) => {
        proxyReq.setHeader('origin', RAILWAY_BACKEND);
      });
      proxy.on('proxyRes', (proxyRes: any, req: any) => {
        const setCookie = proxyRes.headers['set-cookie'];
        if (Array.isArray(setCookie)) {
          const isHttps =
            req.headers['x-forwarded-proto'] === 'https' ||
            (req.headers.referer && String(req.headers.referer).startsWith('https://'));
          proxyRes.headers['set-cookie'] = setCookie.map((cookie: string) => {
            let updated = cookie.replace(/;\s*Domain=[^;]+/gi, '');
            if (!isHttps) {
              updated = updated.replace(/;\s*Secure/gi, '');
            }
            return updated;
          });
        }
      });
    },
  },
  '/health': {
    target: RAILWAY_BACKEND,
    changeOrigin: true,
    secure: true,
  },
};

export default defineConfig({
  plugins: [institutionalAuthPlugin(), react()],
  server: {
    port: 5173,
    host: true,
    allowedHosts: true,
    proxy: proxyConfig,
  },
  preview: {
    port: 5173,
    host: true,
    allowedHosts: true,
    proxy: proxyConfig,
  },
});
