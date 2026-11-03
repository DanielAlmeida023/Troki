import { describe, expect, it, vi, afterEach } from 'vitest';
import { generateKeyPair, SignJWT } from 'jose';
import { AppError } from '../../src/shared/contracts/error-contracts.js';
import { GoogleOIDCAdapter } from '../../src/modules/auth/adapters/GoogleOIDCAdapter.js';
import { SupabaseImageStorage } from '../../src/modules/catalog/infrastructure/ImageStorage.js';
import { ImageService } from '../../src/modules/catalog/ImageService.js';
import { isFreshman } from '../../src/modules/auth/domain/services/FreshmanDetector.js';
describe('Regresiones de disponibilidad y compensación', () => {
  it('aplica la expresión de cachimbo al correo completo, sin aceptar sufijos de dominio', () => {
    expect(isFreshman('20261234@pucp.edu.pe@evil.example', new Date('2026-11-01T12:00:00Z'))).toBe(
      false,
    );
  });
  afterEach(() => vi.unstubAllGlobals());
  it('no convierte una caída de red de Storage en un error interno 500', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
    const storage = new SupabaseImageStorage('https://project.supabase.co', 'secret');
    await expect(storage.put('abc.webp', Buffer.from('x'))).rejects.toMatchObject({
      status: 503,
      code: 'STORAGE_UNAVAILABLE',
    });
  });
  it('usa el contrato remove oficial del bucket, no una ruta de objeto inventada', async () => {
    const request = vi.fn().mockResolvedValue(new Response('[]', { status: 200 }));
    vi.stubGlobal('fetch', request);
    await new SupabaseImageStorage('https://project.supabase.co', 'secret').delete('abc.webp');
    expect(request).toHaveBeenCalledWith(
      'https://project.supabase.co/storage/v1/object/item-images',
      expect.objectContaining({
        method: 'DELETE',
        body: JSON.stringify({ prefixes: ['abc.webp'] }),
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
      }),
    );
  });
  it('firma solo URLs del objeto privado solicitado con duración de 60 segundos', async () => {
    const request = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          signedURL: '/object/sign/item-images/abc.webp?token=temporary-signature',
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', request);
    const result = await new SupabaseImageStorage(
      'https://project.supabase.co',
      'secret',
    ).createSignedReadUrl('abc.webp');
    expect(result).toBe(
      'https://project.supabase.co/storage/v1/object/sign/item-images/abc.webp?token=temporary-signature',
    );
    expect(request).toHaveBeenCalledWith(
      'https://project.supabase.co/storage/v1/object/sign/item-images/abc.webp',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ expiresIn: 60 }) }),
    );
  });
  it.each([
    'https://evil.example/object.webp?token=stolen',
    '/object/sign/item-images/other.webp?token=bad',
    '/object/sign/item-images/abc.webp?missing-token=bad',
  ])('no redirige respuestas de firma inválidas %s', async (signedURL) => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ signedURL }), { status: 200 })),
    );
    await expect(
      new SupabaseImageStorage('https://project.supabase.co', 'secret').createSignedReadUrl(
        'abc.webp',
      ),
    ).rejects.toMatchObject({ status: 503 });
  });
  it('conserva el error SQL primario aunque también falle la eliminación compensatoria', async () => {
    const primary = new AppError(409, 'SQL_FAILURE', 'Persistencia fallida');
    const cleanup = new AppError(503, 'STORAGE_FAILURE', 'Storage caído');
    const service = new ImageService(
      {
        async run() {
          throw primary;
        },
      },
      {
        async put() {},
        async read() {
          return Buffer.alloc(0);
        },
        async delete() {
          throw cleanup;
        },
      },
      {
        async sanitize() {
          return Buffer.from('webp');
        },
      },
      { now: () => new Date() },
    );
    await expect(service.upload('owner', Buffer.from('original'))).rejects.toBe(primary);
    expect(primary.cause).toBeInstanceOf(Error);
    expect((primary.cause as Error).cause).toBe(cleanup);
  });
  it('distingue proveedor JWKS caído de credencial OIDC inválida', async () => {
    const pair = await generateKeyPair('RS256');
    const token = await new SignJWT({ sub: 's' })
      .setProtectedHeader({ alg: 'RS256' })
      .setIssuedAt()
      .setExpirationTime('5m')
      .sign(pair.privateKey);
    const adapter = new GoogleOIDCAdapter('client', async () => {
      throw new TypeError('fetch failed');
    });
    await expect(adapter.verify(token, 'nonce')).rejects.toMatchObject({
      status: 503,
      code: 'IDENTITY_PROVIDER_UNAVAILABLE',
    });
    await expect(adapter.verify('malformed', 'nonce')).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_ID_TOKEN',
    });
  });
});
