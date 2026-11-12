import 'dotenv/config';
import { z } from 'zod';
import { createHandler, problemResponse } from './http/handler.js';
import { createContainer, storageFromEnvironment } from './core/container.js';
import { createPool, PostgresUnitOfWork } from './shared/db/supabase-admin.js';
import { CatalogManagementService } from './modules/catalog/CatalogManagementService.js';
import { PostgresItemRepository } from './modules/catalog/infrastructure/PostgresItemRepository.js';
import { PostgresValuationEngine } from './modules/valuation/infrastructure/PostgresValuationEngine.js';
import { systemClock } from './shared/clock.js';
import { PostgresTransactionalEscrowPort } from './modules/escrow/usecases/PostgresTransactionalEscrowPort.js';
import { PostgresWalletService } from './modules/wallet/usecases/PostgresWalletService.js';
const envSchema = z.object({
  DATABASE_URL: z
    .url()
    .refine(
      (value) => ['postgres:', 'postgresql:'].includes(new URL(value).protocol),
      'DATABASE_URL debe ser PostgreSQL.',
    ),
  GOOGLE_CLIENT_ID: z.string().min(1),
  APP_ORIGIN: z
    .url()
    .refine((value) => {
      const u = new URL(value);
      return (
        ['http:', 'https:'].includes(u.protocol) &&
        u.pathname === '/' &&
        !u.search &&
        !u.hash &&
        !u.username &&
        !u.password
      );
    }, 'APP_ORIGIN debe contener solo un origen HTTP(S).')
    .transform((value) => new URL(value).origin),
  INTEGRATION_MODE: z.enum(['unavailable', 'simulation', 'configured']).default('configured'),
  CRON_SECRET: z.string().min(32).optional(),
});
export async function createRuntime() {
  const env = envSchema.parse(process.env);
  if (process.env.NODE_ENV === 'production' && !env.APP_ORIGIN.startsWith('https://'))
    throw new Error('APP_ORIGIN debe usar HTTPS en producción.');
  if (process.env.NODE_ENV === 'production' && env.INTEGRATION_MODE === 'simulation')
    throw new Error('La simulación está prohibida en producción.');
  const databaseHost = new URL(env.DATABASE_URL).hostname;
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(databaseHost);
  const pool = createPool(
    env.DATABASE_URL,
    process.env.DATABASE_SSL === 'true' || (process.env.NODE_ENV === 'production' && !loopback),
  );
  const db = new PostgresUnitOfWork(pool);
  const catalog = new CatalogManagementService(
    db,
    (tx) => new PostgresItemRepository(tx),
    new PostgresValuationEngine(db),
    systemClock,
  );
  const escrow = env.INTEGRATION_MODE === 'configured'
    ? new PostgresTransactionalEscrowPort(catalog)
    : undefined;
  const wallet = env.INTEGRATION_MODE === 'configured'
    ? new PostgresWalletService(db)
    : undefined;

  const container = createContainer({
    pool,
    googleClientId: env.GOOGLE_CLIENT_ID,
    storage: storageFromEnvironment(process.env),
    simulation: env.INTEGRATION_MODE === 'simulation',
    escrow,
    wallet,
  });
  const handler = createHandler({
    container,
    origin: env.APP_ORIGIN,
    secureCookies: process.env.NODE_ENV === 'production',
    cronSecret: env.CRON_SECRET,
  });
  return { handler, container, pool, close: () => pool.end() };
}
let singleton: ReturnType<typeof createRuntime> | undefined;
export async function handleRoute(request: Request): Promise<Response> {
  try {
    singleton ??= createRuntime().catch((error) => {
      console.error('[FATAL_RUNTIME_BOOT_ERROR]:', error);
      singleton = undefined;
      throw error;
    });
    return (await singleton).handler(request);
  } catch (error) {
    console.error('[ROUTE_ERROR]:', error);
    let detailMsg = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    if (error instanceof z.ZodError) {
      detailMsg = 'ZodValidationError: ' + error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ');
    }
    const problem = {
      type: 'https://troki.app/errors/internal-error',
      title: 'INTERNAL_ERROR',
      status: 500,
      detail: detailMsg,
      instance: request.url ? new URL(request.url, 'http://localhost').pathname : '/unknown',
      code: 'INTERNAL_ERROR',
    };
    return new Response(JSON.stringify(problem), {
      status: 500,
      headers: { 'Content-Type': 'application/problem+json', 'Cache-Control': 'no-store' },
    });
  }
}
