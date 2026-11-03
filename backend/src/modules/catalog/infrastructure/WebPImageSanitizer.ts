import sharp from 'sharp';
import { AppError, invariant } from '../../../shared/contracts/error-contracts.js';
import type { IImageSanitizer } from '../domain/IImageSanitizer.js';
export class WebPImageSanitizer implements IImageSanitizer {
  async sanitize(input: Buffer): Promise<Buffer> {
    invariant(
      input.length > 0 && input.length <= 8 * 1024 * 1024,
      413,
      'IMAGE_TOO_LARGE',
      'La foto debe ocupar entre 1 byte y 8 MiB.',
    );
    try {
      const image = sharp(input, { limitInputPixels: 25000000, failOn: 'warning' });
      const metadata = await image.metadata();
      invariant(
        ['jpeg', 'png', 'webp'].includes(metadata.format ?? '') && (metadata.pages ?? 1) === 1,
        422,
        'UNSUPPORTED_IMAGE',
        'Solo se admiten fotos JPEG, PNG o WebP estáticas.',
      );
      for (const [width, quality] of [
        [1600, 80],
        [1200, 65],
        [800, 50],
      ] as const) {
        // sharp strips EXIF, XMP, ICC and comments unless explicitly asked to keep metadata.
        const output = await image
          .clone()
          .rotate()
          .resize({ width, height: width, fit: 'inside', withoutEnlargement: true })
          .toColourspace('srgb')
          .webp({ quality })
          .toBuffer();
        if (output.length < 300000) return output;
      }
      throw new AppError(
        422,
        'IMAGE_COMPRESSION_FAILED',
        'No fue posible reducir la foto a menos de 300 KB.',
      );
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(422, 'INVALID_IMAGE', 'El contenido no es una foto válida.');
    }
  }
}
