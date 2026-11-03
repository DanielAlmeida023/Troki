export interface IImageSanitizer {
  sanitize(input: Buffer): Promise<Buffer>;
}
