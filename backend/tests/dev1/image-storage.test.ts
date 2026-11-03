import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdir, mkdtemp, rmdir } from 'node:fs/promises';
import {
  LocalImageStorage,
  SupabaseImageStorage,
} from '../../src/modules/catalog/infrastructure/ImageStorage.js';
describe('Adaptadores de almacenamiento de fotos', () => {
  let directory: string;
  beforeAll(async () => {
    await mkdir('.local', { recursive: true });
    directory = await mkdtemp('.local/image-storage-');
  });
  afterAll(async () => {
    await rmdir(directory);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  it('persiste bytes en disco, los recupera desde otra instancia y los elimina', async () => {
    const first = new LocalImageStorage(directory);
    const second = new LocalImageStorage(directory);
    const body = Buffer.from('sanitized-webp');
    await first.put('abc-123.webp', body);
    expect(await second.read('abc-123.webp')).toEqual(body);
    await expect(first.put('abc-123.webp', body)).rejects.toMatchObject({ code: 'EEXIST' });
    await second.delete('abc-123.webp');
    await expect(first.read('abc-123.webp')).rejects.toMatchObject({ code: 'ENOENT' });
  });
  it.each(['../../secret', 'photo.jpg', '/absolute.webp'])(
    'impide claves fuera del directorio: %s',
    async (key) => {
      const storage = new LocalImageStorage(directory);
      await expect(storage.put(key, Buffer.from('x'))).rejects.toMatchObject({ status: 422 });
    },
  );
  it('envía al bucket privado WebP con credencial de servidor y soporta lectura/eliminación', async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 201 }))
      .mockResolvedValueOnce(new Response(new Uint8Array([1, 2, 3]), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }));
    vi.stubGlobal('fetch', request);
    const storage = new SupabaseImageStorage('https://project.supabase.co', 'server-secret');
    await storage.put('abc.webp', Buffer.from([1, 2, 3]));
    expect(await storage.read('abc.webp')).toEqual(Buffer.from([1, 2, 3]));
    await storage.delete('abc.webp');
    expect(request.mock.calls.map((call) => call[1].method)).toEqual(['POST', 'GET', 'DELETE']);
    expect(request.mock.calls[0]![0]).toBe(
      'https://project.supabase.co/storage/v1/object/item-images/abc.webp',
    );
    expect(request.mock.calls[0]![1].headers).toMatchObject({
      Authorization: 'Bearer server-secret',
      'Content-Type': 'image/webp',
    });
  });
  it('traduce errores del proveedor y rechaza claves inválidas', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 503 })));
    const storage = new SupabaseImageStorage('https://project.supabase.co', 'server-secret');
    await expect(storage.put('abc.webp', Buffer.from('x'))).rejects.toMatchObject({
      status: 503,
      code: 'STORAGE_UNAVAILABLE',
    });
    await expect(storage.read('../secret')).rejects.toMatchObject({ status: 422 });
  });
});
