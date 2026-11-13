import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { readFileSync, existsSync } from 'node:fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Ensure backend .env is loaded into process.env
const envPath = resolve(__dirname, '../../backend/.env');
if (existsSync(envPath)) {
  try {
    if (typeof (process as any).loadEnvFile === 'function') {
      (process as any).loadEnvFile(envPath);
    } else {
      const content = readFileSync(envPath, 'utf8');
      for (const line of content.split('\n')) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx > 0) {
          const key = trimmed.slice(0, eqIdx).trim();
          const val = trimmed.slice(eqIdx + 1).trim();
          if (!process.env[key]) {
            process.env[key] = val.replace(/^["']|["']$/g, '');
          }
        }
      }
    }
  } catch (err) {
    console.warn('[SERVER_HARNESS] Could not auto-load backend .env:', err);
  }
}

export interface RunningTestServer {
  url: string;
  isExternal: boolean;
  close: () => Promise<void>;
}

/**
 * Checks if a live server is already accessible at the target URL.
 */
async function probeServer(url: string, timeoutMs = 1500): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(`${url.replace(/\/+$/, '')}/health`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    return res.status === 200 || res.status === 404;
  } catch {
    return false;
  }
}

/**
 * Starts or detects a running Troki backend server.
 * Supports dual-mode execution:
 * Mode A: Connects to external server via TROKI_API_URL / API_BASE_URL if live.
 * Mode B: Ephemeral in-process TCP server via createRuntime() + serveTestHandler().
 */
export async function startTestServer(): Promise<RunningTestServer> {
  const envUrl = process.env.TROKI_API_URL || process.env.API_BASE_URL;

  if (envUrl) {
    const isLive = await probeServer(envUrl);
    if (isLive) {
      return {
        url: envUrl,
        isExternal: true,
        close: async () => {},
      };
    }
    console.warn(`[SERVER_HARNESS] Configured TROKI_API_URL (${envUrl}) was unreachable. Falling back to in-process runtime...`);
  }

  // Fallback / Default: Boot an ephemeral TCP server backed by PostgreSQL.
  // By default an isolated local PostgreSQL 16 (embedded) with all migrations is used so the
  // suite is fast, deterministic and never touches the shared cloud database.
  // Set TROKI_USE_REMOTE_DB=true to run against DATABASE_URL from backend/.env instead.
  let dbHelper: { url: string; stop: () => Promise<void> } | undefined;
  try {
    if (process.env.TROKI_USE_REMOTE_DB !== 'true') {
      const { testDatabase } = await import('../../backend/tests/helpers/database.js');
      dbHelper = await testDatabase();
      process.env.DATABASE_URL = dbHelper.url;
      process.env.DATABASE_SSL = 'false';
      process.env.GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || 'test-google-client-id';
      process.env.APP_ORIGIN = process.env.APP_ORIGIN || 'http://localhost:3000';
      process.env.INTEGRATION_MODE = 'configured';
    }

    // Dynamic import of backend runtime factory
    const { createRuntime } = await import('../../backend/src/runtime.js');
    const runtime = await createRuntime();

    // Spawn an ephemeral Node HTTP server on 127.0.0.1:0
    const server = createServer(async (req, res) => {
      const parts: Buffer[] = [];
      for await (const part of req) {
        parts.push(Buffer.from(part as Uint8Array));
      }
      const response = await runtime.handler(
        new Request(`http://127.0.0.1${req.url}`, {
          method: req.method,
          headers: req.headers as Record<string, string>,
          body: parts.length ? Buffer.concat(parts) : undefined,
        }),
      );
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    if (!address || typeof address === 'string') {
      throw new Error('Failed to obtain ephemeral port for test server');
    }

    const testUrl = `http://127.0.0.1:${address.port}`;

    return {
      url: testUrl,
      isExternal: false,
      close: async () => {
        await new Promise<void>((resolve, reject) => {
          server.close((err) => (err ? reject(err) : resolve()));
        });
        if (runtime.close) {
          await runtime.close();
        }
        await dbHelper?.stop();
      },
    };
  } catch (error) {
    console.error('[SERVER_HARNESS] Failed to boot in-process test server:', error);
    await dbHelper?.stop().catch(() => {});
    throw error;
  }
}
