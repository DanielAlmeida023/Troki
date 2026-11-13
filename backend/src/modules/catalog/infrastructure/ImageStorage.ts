import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { AppError, invariant } from '../../../shared/contracts/error-contracts.js';
import { z } from 'zod';
import type { IImageStorage } from '../domain/IImageStorage.js';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';

export class LocalImageStorage implements IImageStorage {
  constructor(private readonly directory: string) {}
  private path(key: string) {
    invariant(
      /^[a-f0-9-]+\.webp$/.test(key),
      422,
      'INVALID_IMAGE_KEY',
      'Identificador de imagen inválido.',
    );
    return resolve(this.directory, key);
  }
  async put(key: string, body: Buffer): Promise<void> {
    await mkdir(this.directory, { recursive: true });
    await writeFile(this.path(key), body, { flag: 'wx' });
  }
  read(key: string) {
    return readFile(this.path(key));
  }
  async delete(key: string): Promise<void> {
    await unlink(this.path(key));
  }
}

export class CloudflareR2ImageStorage implements IImageStorage {
  private client: S3Client;
  constructor(
    private readonly accountId: string,
    private readonly accessKeyId: string,
    private readonly secretAccessKey: string,
    private readonly bucket = 'troki-images',
  ) {
    this.client = new S3Client({
      region: 'auto',
      endpoint: `https://${this.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: this.accessKeyId,
        secretAccessKey: this.secretAccessKey,
      },
    });
  }

  private validateKey(key: string) {
    invariant(
      /^[a-f0-9-]+\.webp$/.test(key),
      422,
      'INVALID_IMAGE_KEY',
      'Identificador de imagen inválido.',
    );
  }

  async put(key: string, body: Buffer): Promise<void> {
    this.validateKey(key);
    try {
      await this.client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: body,
          ContentType: 'image/webp',
        }),
      );
    } catch (error) {
      const failure = new AppError(
        503,
        'STORAGE_UNAVAILABLE',
        'El servicio de almacenamiento de imágenes no está disponible temporalmente.',
      );
      failure.cause = error;
      throw failure;
    }
  }

  async read(key: string): Promise<Buffer> {
    this.validateKey(key);
    try {
      const response = await this.client.send(
        new GetObjectCommand({
          Bucket: this.bucket,
          Key: key,
        }),
      );
      const byteArray = await response.Body?.transformToByteArray();
      if (!byteArray) {
        throw new Error('Respuesta de imagen vacía del almacenamiento');
      }
      return Buffer.from(byteArray);
    } catch (error) {
      const failure = new AppError(
        503,
        'STORAGE_UNAVAILABLE',
        'El servicio de almacenamiento de imágenes no está disponible temporalmente.',
      );
      failure.cause = error;
      throw failure;
    }
  }

  async delete(key: string): Promise<void> {
    this.validateKey(key);
    try {
      await this.client.send(
        new DeleteObjectCommand({
          Bucket: this.bucket,
          Key: key,
        }),
      );
    } catch (error) {
      const failure = new AppError(
        503,
        'STORAGE_UNAVAILABLE',
        'El servicio de almacenamiento de imágenes no está disponible temporalmente.',
      );
      failure.cause = error;
      throw failure;
    }
  }
}

export class SupabaseImageStorage implements IImageStorage {
  constructor(
    private readonly url: string,
    private readonly serviceKey: string,
    private readonly bucket = 'item-images',
  ) {}
  private async request(method: string, key: string, body?: Buffer) {
    invariant(
      /^[a-f0-9-]+\.webp$/.test(key),
      422,
      'INVALID_IMAGE_KEY',
      'Identificador de imagen inválido.',
    );
    try {
      const result = await fetch(
        `${this.url}/storage/v1/object/${method === 'SIGN' ? 'sign/' : ''}${encodeURIComponent(this.bucket)}${method === 'DELETE' ? '' : `/${key}`}`,
        {
          method: method === 'SIGN' ? 'POST' : method,
          headers: {
            Authorization: `Bearer ${this.serviceKey}`,
            apikey: this.serviceKey,
            'Content-Type':
              method === 'DELETE' || method === 'SIGN' ? 'application/json' : 'image/webp',
          },
          body:
            method === 'SIGN'
              ? JSON.stringify({ expiresIn: 60 })
              : method === 'DELETE'
                ? JSON.stringify({ prefixes: [key] })
                : body
                  ? new Uint8Array(body)
                  : undefined,
          signal: AbortSignal.timeout(10000),
        },
      );
      invariant(
        result.ok,
        503,
        'STORAGE_UNAVAILABLE',
        'El almacenamiento de imágenes no está disponible.',
      );
      return result;
    } catch (error) {
      if (error instanceof AppError) throw error;
      const failure = new AppError(
        503,
        'STORAGE_UNAVAILABLE',
        'El almacenamiento de imágenes no está disponible.',
      );
      failure.cause = error;
      throw failure;
    }
  }
  async put(key: string, body: Buffer): Promise<void> {
    await this.request('POST', key, body);
  }
  async read(key: string) {
    return Buffer.from(await (await this.request('GET', key)).arrayBuffer());
  }
  async delete(key: string): Promise<void> {
    await this.request('DELETE', key);
  }
  async createSignedReadUrl(key: string): Promise<string> {
    try {
      const result = await this.request('SIGN', key);
      const { signedURL } = z.object({ signedURL: z.string() }).parse(await result.json());
      invariant(
        signedURL.startsWith(`/object/sign/${encodeURIComponent(this.bucket)}/${key}?`),
        503,
        'STORAGE_UNAVAILABLE',
        'Respuesta de firma inválida.',
      );
      const url = new URL(`/storage/v1${signedURL}`, this.url);
      invariant(
        url.searchParams.get('token'),
        503,
        'STORAGE_UNAVAILABLE',
        'Respuesta de firma inválida.',
      );
      return url.toString();
    } catch (error) {
      if (error instanceof AppError) throw error;
      const failure = new AppError(
        503,
        'STORAGE_UNAVAILABLE',
        'El almacenamiento de imágenes no está disponible.',
      );
      failure.cause = error;
      throw failure;
    }
  }
}
