import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { testDatabase } from '../helpers/database.js';
import { IdentityAuthService } from '../../src/modules/auth/IdentityAuthService.js';
import { GoogleOIDCAdapter } from '../../src/modules/auth/adapters/GoogleOIDCAdapter.js';
import { PostgresUnitOfWork } from '../../src/shared/db/supabase-admin.js';
import { systemClock } from '../../src/shared/clock.js';

describe('Vinculación de cuentas antiguas con Google verificado', () => {
  let db: Awaited<ReturnType<typeof testDatabase>>;
  let service: IdentityAuthService;
  let privateKey: CryptoKey;
  beforeAll(async () => {
    db = await testDatabase();
    const pair = await generateKeyPair('RS256');
    privateKey = pair.privateKey;
    const key = await exportJWK(pair.publicKey);
    key.kid = 'link-test';
    service = new IdentityAuthService(
      new PostgresUnitOfWork(db.pool),
      new GoogleOIDCAdapter('link-client', createLocalJWKSet({ keys: [key] })),
      systemClock,
    );
  });
  afterAll(async () => {
    await db?.stop();
  });

  async function credential(email: string, sub: string, verified = true) {
    const challenge = await service.challenge();
    const token = await new SignJWT({
      email,
      sub,
      name: 'Alumno Google',
      hd: 'pucp.edu.pe',
      email_verified: verified,
      nonce: challenge.nonce,
    })
      .setProtectedHeader({ alg: 'RS256', kid: 'link-test' })
      .setIssuer('https://accounts.google.com')
      .setAudience('link-client')
      .setIssuedAt()
      .setExpirationTime('5m')
      .sign(privateKey);
    return { token, secret: challenge.secret };
  }
  async function login(email: string, sub: string) {
    const c = await credential(email, sub);
    return service.callback(c.token, c.secret);
  }

  it('conserva usuario, rol, sesión anterior, saldo y ledger; no repite el bono', async () => {
    const email = 'legacy-link@pucp.edu.pe';
    const legacy = await service.loginInstitutional({ email, fullName: 'Alumno anterior' });
    await db.pool.query("UPDATE users SET role='ROLE_MODERATOR' WHERE id=$1", [legacy.user.id]);
    await db.pool.query(
      'UPDATE wallets SET balance_available=27,balance_locked=8 WHERE user_id=$1',
      [legacy.user.id],
    );
    const before = (await db.pool.query('SELECT * FROM wallets WHERE user_id=$1', [legacy.user.id]))
      .rows;
    const ledger = (await db.pool.query('SELECT * FROM ledger_entries ORDER BY id')).rows;
    for (let i = 0; i < 2; i++) {
      const result = await login(email, 'verified-link-sub');
      expect(result.user.id).toBe(legacy.user.id);
      expect(result.user.role).toBe('ROLE_MODERATOR');
      expect((await service.authenticate(result.token)).id).toBe(legacy.user.id);
    }
    expect((await service.authenticate(legacy.token)).id).toBe(legacy.user.id);
    expect(
      (await db.pool.query('SELECT * FROM wallets WHERE user_id=$1', [legacy.user.id])).rows,
    ).toEqual(before);
    expect((await db.pool.query('SELECT * FROM ledger_entries ORDER BY id')).rows).toEqual(ledger);
    expect(
      (await db.pool.query('SELECT google_sub FROM users WHERE id=$1', [legacy.user.id])).rows[0]
        .google_sub,
    ).toBe('verified-link-sub');
  });

  it('rechaza correo no verificado y conserva la identidad antigua', async () => {
    const email = 'unverified-link@pucp.edu.pe';
    const legacy = await service.loginInstitutional({ email, fullName: 'Alumno' });
    const c = await credential(email, 'unverified-sub', false);
    await expect(service.callback(c.token, c.secret)).rejects.toMatchObject({ status: 401 });
    expect(
      (await db.pool.query('SELECT google_sub FROM users WHERE id=$1', [legacy.user.id])).rows[0]
        .google_sub,
    ).toBe('pucp-oidc-unverified-link');
  });

  it('no reemplaza una identidad Google ya vinculada a otro sub', async () => {
    const email = 'already-linked@pucp.edu.pe';
    const original = await login(email, 'original-google-sub');
    await expect(login(email, 'different-google-sub')).rejects.toMatchObject({ code: '23505' });
    expect((await service.authenticate(original.token)).id).toBe(original.user.id);
    expect(
      (await db.pool.query('SELECT google_sub FROM users WHERE id=$1', [original.user.id])).rows[0]
        .google_sub,
    ).toBe('original-google-sub');
  });

  it('dos accesos concurrentes conservan un único usuario y una billetera', async () => {
    const email = 'concurrent-link@pucp.edu.pe';
    const legacy = await service.loginInstitutional({ email, fullName: 'Alumno' });
    const results = await Promise.all([
      login(email, 'concurrent-sub'),
      login(email, 'concurrent-sub'),
    ]);
    expect(results.map((r) => r.user.id)).toEqual([legacy.user.id, legacy.user.id]);
    expect(
      (
        await db.pool.query('SELECT count(*)::int AS n FROM wallets WHERE user_id=$1', [
          legacy.user.id,
        ])
      ).rows[0].n,
    ).toBe(1);
    expect(
      (
        await db.pool.query(
          'SELECT count(*)::int AS n FROM ledger_entries WHERE wallet_id IN (SELECT id FROM wallets WHERE user_id=$1)',
          [legacy.user.id],
        )
      ).rows[0].n,
    ).toBe(1);
  });
});
