import { beforeAll, describe, expect, it } from 'vitest';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { GoogleOIDCAdapter } from '../../src/modules/auth/adapters/GoogleOIDCAdapter.js';
describe('Google OIDC: verificación criptográfica real', () => {
  let privateKey: CryptoKey;
  let adapter: GoogleOIDCAdapter;
  beforeAll(async () => {
    const pair = await generateKeyPair('RS256');
    privateKey = pair.privateKey;
    const jwk = await exportJWK(pair.publicKey);
    jwk.kid = 'test-key';
    adapter = new GoogleOIDCAdapter('client-id', createLocalJWKSet({ keys: [jwk] }));
  });
  async function token(
    overrides: Record<string, unknown> = {},
    aud = 'client-id',
    iss = 'https://accounts.google.com',
    expires = '5m',
  ) {
    return new SignJWT({
      sub: 'google-sub',
      email: '20261234@pucp.edu.pe',
      email_verified: true,
      hd: 'pucp.edu.pe',
      name: 'Alumno',
      nonce: 'challenge',
      ...overrides,
    })
      .setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
      .setAudience(aud)
      .setIssuer(iss)
      .setIssuedAt(typeof overrides.iat === 'number' ? overrides.iat : undefined)
      .setExpirationTime(typeof overrides.exp === 'number' ? overrides.exp : expires)
      .sign(privateKey);
  }
  it('acepta firma, emisor, audiencia, nonce y correo institucional válidos', async () => {
    expect(await adapter.verify(await token(), 'challenge')).toMatchObject({
      sub: 'google-sub',
      email: '20261234@pucp.edu.pe',
      name: 'Alumno',
    });
  });
  it.each([
    { hd: 'gmail.com' },
    { email: 'forged@gmail.com' },
    { email_verified: false },
    { nonce: 'other' },
    { sub: '' },
    { exp: 0 },
    { iat: 0 },
  ])('rechaza reclamos inválidos %j', async (overrides) => {
    await expect(adapter.verify(await token(overrides), 'challenge')).rejects.toMatchObject({
      status: 401,
    });
  });
  it('rechaza audiencia, emisor, caducidad y firma manipulada', async () => {
    for (const jwt of [
      await token({}, 'other'),
      await token({}, 'https://evil.example'),
      await token({}, 'client-id', 'https://accounts.google.com', '-1m'),
    ])
      await expect(adapter.verify(jwt, 'challenge')).rejects.toMatchObject({ status: 401 });
    const jwt = await token();
    const parts = jwt.split('.');
    parts[1] = Buffer.from('{"sub":"forged"}').toString('base64url');
    await expect(adapter.verify(parts.join('.'), 'challenge')).rejects.toMatchObject({
      status: 401,
    });
  });
});
