"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CloudinaryService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const cloudinary_1 = require("cloudinary");
const stream_1 = require("stream");
const crypto_1 = require("crypto");
let CloudinaryService = class CloudinaryService {
    config;
    constructor(config) {
        this.config = config;
        cloudinary_1.v2.config({
            cloud_name: this.config.getOrThrow('CLOUDINARY_CLOUD_NAME'),
            api_key: this.config.getOrThrow('CLOUDINARY_API_KEY'),
            api_secret: this.config.getOrThrow('CLOUDINARY_API_SECRET'),
            secure: true,
        });
    }
    async uploadBuffer(buffer, filename, folder) {
        return new Promise((resolve, reject) => {
            const uploadStream = cloudinary_1.v2.uploader.upload_stream({
                folder,
                public_id: filename,
                resource_type: 'raw',
                use_filename: false,
                unique_filename: false,
                type: 'upload',
            }, (error, result) => {
                if (error)
                    return reject(new Error(error.message ?? 'Upload échoué'));
                if (!result)
                    return reject(new Error('Upload échoué : aucun résultat retourné'));
                resolve(result);
            });
            const readable = new stream_1.Readable();
            readable.push(buffer);
            readable.push(null);
            readable.pipe(uploadStream);
        });
    }
    async deleteFile(publicId, resourceType = 'raw') {
        await cloudinary_1.v2.uploader.destroy(publicId, {
            resource_type: resourceType,
        });
    }
    generateSignedUrl(publicId, fileUrl) {
        if (fileUrl && fileUrl.includes('/image/upload/'))
            return fileUrl;
        if (fileUrl && fileUrl.includes('/video/upload/'))
            return fileUrl;
        if (fileUrl)
            return fileUrl;
        return cloudinary_1.v2.url(publicId, { secure: true, resource_type: 'raw' });
    }
    buildCorrectSignedUrl(publicId, resourceType = 'raw', expiresInSeconds = 3600) {
        const cloudName = this.config.getOrThrow('CLOUDINARY_CLOUD_NAME');
        const apiSecret = this.config.getOrThrow('CLOUDINARY_API_SECRET');
        const expiresAt = Math.floor(Date.now() / 1000) + expiresInSeconds;
        const paramString = `expires_at=${expiresAt}&public_id=${publicId}`;
        const signature = (0, crypto_1.createHash)('sha1')
            .update(paramString + apiSecret)
            .digest('hex');
        const sigToken = Buffer.from(signature.substring(0, 8))
            .toString('base64')
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=/g, '');
        return `https://res.cloudinary.com/${cloudName}/${resourceType}/upload/s--${sigToken}--/${publicId}`;
    }
    async fetchFileBuffer(publicId, fileUrl) {
        const cloudName = this.config.getOrThrow('CLOUDINARY_CLOUD_NAME');
        const apiKey = this.config.getOrThrow('CLOUDINARY_API_KEY');
        const apiSecret = this.config.getOrThrow('CLOUDINARY_API_SECRET');
        const credentials = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64');
        const basicAuth = `Basic ${credentials}`;
        const signedUrl = this.buildCorrectSignedUrl(publicId, 'raw', 3600);
        const r1 = await fetch(signedUrl);
        if (r1.ok) {
            const ab = await r1.arrayBuffer();
            return {
                buffer: Buffer.from(ab),
                contentType: r1.headers.get('content-type') ?? 'application/octet-stream',
            };
        }
        const r2 = await fetch(fileUrl, { headers: { Authorization: basicAuth } });
        if (r2.ok) {
            const ab = await r2.arrayBuffer();
            return {
                buffer: Buffer.from(ab),
                contentType: r2.headers.get('content-type') ?? 'application/octet-stream',
            };
        }
        const minimalUrl = `https://res.cloudinary.com/${cloudName}/raw/upload/${publicId}`;
        const r3 = await fetch(minimalUrl, {
            headers: { Authorization: basicAuth },
        });
        if (r3.ok) {
            const ab = await r3.arrayBuffer();
            return {
                buffer: Buffer.from(ab),
                contentType: r3.headers.get('content-type') ?? 'application/octet-stream',
            };
        }
        throw new Error(`Impossible de récupérer le fichier Cloudinary.\n` +
            `  [1] URL signée (${signedUrl}): ${r1.status}\n` +
            `  [2] URL directe Basic Auth (${fileUrl}): ${r2.status}\n` +
            `  [3] URL minimale (${minimalUrl}): ${r3.status}\n` +
            `Public ID: "${publicId}"`);
    }
};
exports.CloudinaryService = CloudinaryService;
exports.CloudinaryService = CloudinaryService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], CloudinaryService);
//# sourceMappingURL=cloudinary.service.js.map