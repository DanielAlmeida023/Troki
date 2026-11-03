export interface IImageStorage {
  /** Private Supabase buckets can serve sanitized bytes through a 60-second signed URL. */
  createSignedReadUrl?(key: string): Promise<string>;
  put(key: string, body: Buffer): Promise<void>;
  read(key: string): Promise<Buffer>;
  delete(key: string): Promise<void>;
}
