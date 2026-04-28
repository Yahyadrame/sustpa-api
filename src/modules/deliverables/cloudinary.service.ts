import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  v2 as cloudinary,
  UploadApiResponse,
  UploadApiErrorResponse,
} from 'cloudinary';
import { Readable } from 'stream';
import { createHash } from 'crypto';

@Injectable()
export class CloudinaryService {
  constructor(private readonly config: ConfigService) {
    cloudinary.config({
      cloud_name: this.config.getOrThrow<string>('CLOUDINARY_CLOUD_NAME'),
      api_key: this.config.getOrThrow<string>('CLOUDINARY_API_KEY'),
      api_secret: this.config.getOrThrow<string>('CLOUDINARY_API_SECRET'),
      secure: true,
    });
  }

  async uploadBuffer(
    buffer: Buffer,
    filename: string,
    folder: string,
  ): Promise<UploadApiResponse> {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          public_id: filename,
          resource_type: 'raw',
          use_filename: false,
          unique_filename: false,
          type: 'upload',
        },
        (
          error: UploadApiErrorResponse | undefined,
          result: UploadApiResponse | undefined,
        ) => {
          if (error) return reject(new Error(error.message ?? 'Upload échoué'));
          if (!result)
            return reject(new Error('Upload échoué : aucun résultat retourné'));
          resolve(result);
        },
      );

      const readable = new Readable();
      readable.push(buffer);
      readable.push(null);
      readable.pipe(uploadStream);
    });
  }

  async deleteFile(
    publicId: string,
    resourceType: 'raw' | 'image' | 'auto' = 'raw',
  ): Promise<void> {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
    });
  }

  generateSignedUrl(publicId: string, fileUrl?: string): string {
    if (fileUrl && fileUrl.includes('/image/upload/')) return fileUrl;
    if (fileUrl && fileUrl.includes('/video/upload/')) return fileUrl;
    if (fileUrl) return fileUrl;
    return cloudinary.url(publicId, { secure: true, resource_type: 'raw' });
  }

  // Génère une URL Cloudinary signée manuellement selon la spec officielle :
  // SHA1("expires_at=T&public_id=P" + api_secret) → sigToken → /s--TOKEN--/
  // Contourne le bug du SDK qui ignore expires_at dans cloudinary.url()
  private buildCorrectSignedUrl(
    publicId: string,
    resourceType: 'raw' | 'image' | 'video' = 'raw',
    expiresInSeconds = 3600,
  ): string {
    const cloudName = this.config.getOrThrow<string>('CLOUDINARY_CLOUD_NAME');
    const apiSecret = this.config.getOrThrow<string>('CLOUDINARY_API_SECRET');

    const expiresAt = Math.floor(Date.now() / 1000) + expiresInSeconds;

    // Paramètres triés alphabétiquement puis concaténés
    const paramString = `expires_at=${expiresAt}&public_id=${publicId}`;

    // SHA1(paramString + apiSecret) — sans & avant le secret
    const signature = createHash('sha1')
      .update(paramString + apiSecret)
      .digest('hex');

    // Token : 8 premiers chars hex → base64url
    const sigToken = Buffer.from(signature.substring(0, 8))
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');

    return `https://res.cloudinary.com/${cloudName}/${resourceType}/upload/s--${sigToken}--/${publicId}`;
  }

  // Fetch le fichier depuis Cloudinary côté serveur avec 3 stratégies en cascade
  async fetchFileBuffer(
    publicId: string,
    fileUrl: string,
  ): Promise<{ buffer: Buffer; contentType: string }> {
    const cloudName = this.config.getOrThrow<string>('CLOUDINARY_CLOUD_NAME');
    const apiKey = this.config.getOrThrow<string>('CLOUDINARY_API_KEY');
    const apiSecret = this.config.getOrThrow<string>('CLOUDINARY_API_SECRET');

    const credentials = Buffer.from(`${apiKey}:${apiSecret}`).toString(
      'base64',
    );
    const basicAuth = `Basic ${credentials}`;

    // Tentative 1 — URL signée manuellement (SHA1 correct)
    const signedUrl = this.buildCorrectSignedUrl(publicId, 'raw', 3600);
    const r1 = await fetch(signedUrl);
    if (r1.ok) {
      const ab = await r1.arrayBuffer();
      return {
        buffer: Buffer.from(ab),
        contentType:
          r1.headers.get('content-type') ?? 'application/octet-stream',
      };
    }

    // Tentative 2 — fileUrl propre + Basic Auth
    const r2 = await fetch(fileUrl, { headers: { Authorization: basicAuth } });
    if (r2.ok) {
      const ab = await r2.arrayBuffer();
      return {
        buffer: Buffer.from(ab),
        contentType:
          r2.headers.get('content-type') ?? 'application/octet-stream',
      };
    }

    // Tentative 3 — URL sans version + Basic Auth
    const minimalUrl = `https://res.cloudinary.com/${cloudName}/raw/upload/${publicId}`;
    const r3 = await fetch(minimalUrl, {
      headers: { Authorization: basicAuth },
    });
    if (r3.ok) {
      const ab = await r3.arrayBuffer();
      return {
        buffer: Buffer.from(ab),
        contentType:
          r3.headers.get('content-type') ?? 'application/octet-stream',
      };
    }

    throw new Error(
      `Impossible de récupérer le fichier Cloudinary.\n` +
        `  [1] URL signée (${signedUrl}): ${r1.status}\n` +
        `  [2] URL directe Basic Auth (${fileUrl}): ${r2.status}\n` +
        `  [3] URL minimale (${minimalUrl}): ${r3.status}\n` +
        `Public ID: "${publicId}"`,
    );
  }
}
