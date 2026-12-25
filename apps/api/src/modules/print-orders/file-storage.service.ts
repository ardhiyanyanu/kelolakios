import type { Readable } from 'node:stream';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  NoSuchKey,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { Injectable, type OnModuleDestroy } from '@nestjs/common';

/** The private bucket. Only the API can reach it. */
@Injectable()
export class FileStorageService implements OnModuleDestroy {
  private readonly bucket = setting('BUCKET_NAME');
  private readonly client = new S3Client({
    endpoint: setting('BUCKET_ENDPOINT'),
    region: setting('BUCKET_REGION'),
    credentials: {
      accessKeyId: setting('BUCKET_ACCESS_KEY_ID'),
      secretAccessKey: setting('BUCKET_SECRET_ACCESS_KEY'),
    },
    forcePathStyle: process.env.BUCKET_PATH_STYLE === 'true',
    // The default sends a stream in a format that not every S3 server knows.
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
    requestHandler: { connectionTimeout: 5_000, socketTimeout: 60_000 },
  });

  /** Fails when the stream fails, and then stores nothing. */
  async put(key: string, content: Readable, size: number): Promise<void> {
    const abort = new AbortController();
    content.once('error', () => abort.abort());
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: content,
        ContentLength: size,
      }),
      { abortSignal: abort.signal },
    );
  }

  /** `undefined`: there is no such file. */
  async get(key: string): Promise<Readable | undefined> {
    try {
      const { Body } = await this.client.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      return Body as Readable;
    } catch (error) {
      if (error instanceof NoSuchKey) return undefined;
      throw error;
    }
  }

  /** Does nothing for a file that does not exist. */
  async delete(keys: string[]): Promise<void> {
    await Promise.all(
      keys.map((Key) =>
        this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key })),
      ),
    );
  }

  onModuleDestroy() {
    this.client.destroy();
  }
}

function setting(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set. See .env.example.`);
  }
  return value;
}
