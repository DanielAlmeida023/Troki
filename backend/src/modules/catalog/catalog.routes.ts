import { z } from 'zod';
import {
  boundedBody,
  currentUser,
  json,
  mutationUser,
  readJson,
  type HttpContext,
} from '../../http/context.js';
import { AppError, invariant } from '../../shared/contracts/error-contracts.js';
import { createItemSchema, patchItemSchema } from '../../shared/contracts/marketplace-contracts.js';
export async function catalogRoute(
  req: Request,
  ctx: HttpContext,
  path: string,
): Promise<Response | undefined> {
  if (path === 'images' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const type = req.headers.get('content-type');
    invariant(
      type?.toLowerCase().startsWith('multipart/form-data'),
      415,
      'UNSUPPORTED_MEDIA_TYPE',
      'Formato de envío no admitido. Por favor selecciona una foto válida.',
    );
    const body = await boundedBody(req, 4 * 1024 * 1024 + 16384);
    let data: FormData;
    try {
      data = await new Response(new Uint8Array(body), {
        headers: { 'content-type': type! },
      }).formData();
    } catch {
      throw new AppError(400, 'INVALID_MULTIPART', 'No se pudo procesar la imagen enviada.');
    }
    const files = [...data.values()].filter((v): v is File => v instanceof File);
    invariant(
      files.length === 1,
      422,
      'PHOTO_REQUIRED',
      'Envía exactamente una foto.',
    );
    const file = files[0]!;
    invariant(
      file.size <= 4 * 1024 * 1024,
      413,
      'IMAGE_TOO_LARGE',
      'La foto no puede superar 4 MiB.',
    );
    return json(
      await ctx.container.images.upload(user.id, Buffer.from(await file.arrayBuffer())),
      201,
    );
  }
  const image = /^images\/([^/]+)$/.exec(path);
  if (image && req.method === 'GET') {
    const id = z.uuid().parse(image[1]);
    const user = await currentUser(ctx, req, false);
    const result = await ctx.container.images.resolveRead(id, user?.id);
    return 'signedUrl' in result
      ? new Response(null, { status: 307, headers: { Location: result.signedUrl } })
      : new Response(new Uint8Array(result.body), { headers: { 'Content-Type': 'image/webp' } });
  }
  if (path === '' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    return json(
      await ctx.container.catalog.create(user.id, createItemSchema.parse(await readJson(req))),
      201,
    );
  }
  if (path === 'my' && req.method === 'GET') {
    const user = await currentUser(ctx, req);
    const items = await ctx.container.catalog.listByOwner(user.id);
    return json({ data: items, items, total: items.length });
  }
  if (path === 'favorites' && req.method === 'GET') {
    const user = await currentUser(ctx, req);
    const itemIds = await ctx.container.favoriteRepo.listByUser(user.id);
    return json({ itemIds, total: itemIds.length });
  }
  if (path === 'favorites' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = z.object({ itemId: z.string().uuid() }).parse(await readJson(req));
    const isFav = await ctx.container.favoriteRepo.isFavorite(user.id, body.itemId);
    if (isFav) {
      await ctx.container.favoriteRepo.remove(user.id, body.itemId);
      return json({ saved: false, itemId: body.itemId });
    } else {
      await ctx.container.favoriteRepo.add(user.id, body.itemId);
      return json({ saved: true, itemId: body.itemId });
    }
  }
  const favMatch = /^([^/]+)\/favorite$/.exec(path);
  if (favMatch && (req.method === 'POST' || req.method === 'DELETE')) {
    const itemId = z.uuid().parse(favMatch[1]);
    const user = await mutationUser(ctx, req);
    if (req.method === 'DELETE') {
      await ctx.container.favoriteRepo.remove(user.id, itemId);
      return json({ saved: false, itemId });
    }
    const isFav = await ctx.container.favoriteRepo.isFavorite(user.id, itemId);
    if (isFav) {
      await ctx.container.favoriteRepo.remove(user.id, itemId);
      return json({ saved: false, itemId });
    } else {
      await ctx.container.favoriteRepo.add(user.id, itemId);
      return json({ saved: true, itemId });
    }
  }
  const match = /^([^/]+)(\/pause)?$/.exec(path);
  if (!match) return;
  if (!['GET', 'PATCH', 'DELETE'].includes(req.method)) return;
  const id = z.uuid().parse(match[1]);
  if (!match[2] && req.method === 'GET') {
    const user = await currentUser(ctx, req, false);
    return json(await ctx.container.catalog.get(id, user?.id));
  }
  if (!match[2] && req.method === 'PATCH') {
    const user = await mutationUser(ctx, req);
    return json(
      await ctx.container.catalog.patch(user.id, id, patchItemSchema.parse(await readJson(req))),
    );
  }
  if (match[2] && req.method === 'DELETE') {
    const user = await mutationUser(ctx, req);
    await ctx.container.catalog.pause(user.id, id);
    return new Response(null, { status: 204 });
  }
  if (!match[2] && req.method === 'DELETE') {
    const user = await mutationUser(ctx, req);
    await ctx.container.catalog.delete(user.id, id);
    return new Response(null, { status: 204 });
  }
}
