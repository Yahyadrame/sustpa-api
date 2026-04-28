import { ConfigService } from '@nestjs/config';
import { UploadApiResponse } from 'cloudinary';
export declare class CloudinaryService {
    private readonly config;
    constructor(config: ConfigService);
    uploadBuffer(buffer: Buffer, filename: string, folder: string): Promise<UploadApiResponse>;
    deleteFile(publicId: string, resourceType?: 'raw' | 'image' | 'auto'): Promise<void>;
    generateSignedUrl(publicId: string, fileUrl?: string): string;
    private buildCorrectSignedUrl;
    fetchFileBuffer(publicId: string, fileUrl: string): Promise<{
        buffer: Buffer;
        contentType: string;
    }>;
}
