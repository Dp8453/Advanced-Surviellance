import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import fs from 'fs';
import path from 'path';
import { logger } from '../utils/logger';
import { awsConfig } from '../config/aws.config';

let s3Client: S3Client | null = null;
if (awsConfig.isConfigured) {
  s3Client = new S3Client({
    region: awsConfig.region,
    credentials: {
      accessKeyId: awsConfig.accessKeyId,
      secretAccessKey: awsConfig.secretAccessKey,
    },
  });
}

/**
 * Uploads a file to S3 or saves it locally if S3 is not configured.
 * @param filePath Path to the temporary file on local disk
 * @param key Target S3 key or target local path suffix (e.g. 'videos/video.mp4')
 * @returns The public URL of the uploaded asset
 */
export async function uploadFile(filePath: string, key: string): Promise<string> {
  const fileName = path.basename(key);
  const folderName = path.dirname(key); // e.g. 'videos', 'frames'

  if (awsConfig.isConfigured && s3Client) {
    try {
      const fileStream = fs.createReadStream(filePath);
      const bucket = awsConfig.bucketName;
      
      let contentType = 'application/octet-stream';
      if (key.endsWith('.mp4')) contentType = 'video/mp4';
      else if (key.endsWith('.jpg') || key.endsWith('.jpeg')) contentType = 'image/jpeg';
      else if (key.endsWith('.png')) contentType = 'image/png';

      await s3Client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: fileStream,
          ContentType: contentType,
        })
      );

      return `https://${bucket}.s3.${awsConfig.region}.amazonaws.com/${key}`;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      logger.error({ err: errorMessage, key }, 'AWS S3 upload failed, falling back to local storage');
    }
  }

  // Fallback: Save file to local uploads directory
  const uploadsBaseDir = path.join(__dirname, '..', '..', 'uploads');
  const targetDir = path.join(uploadsBaseDir, folderName);
  
  // Ensure target folder exists
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  const targetPath = path.join(targetDir, fileName);
  
  // Copy file from temp path to target path if they are different
  if (filePath !== targetPath && fs.existsSync(filePath)) {
    fs.copyFileSync(filePath, targetPath);
  }

  // Return a relative URL that our Express server will serve statically
  return `/uploads/${folderName}/${fileName}`;
}

/**
 * Uploads raw buffer data (e.g. extracted frames) to S3 or local files.
 */
export async function uploadBuffer(buffer: Buffer, key: string): Promise<string> {
  const fileName = path.basename(key);
  const folderName = path.dirname(key);

  if (awsConfig.isConfigured && s3Client) {
    try {
      const bucket = awsConfig.bucketName;
      
      let contentType = 'image/jpeg';
      if (key.endsWith('.png')) contentType = 'image/png';

      await s3Client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: buffer,
          ContentType: contentType,
        })
      );

      return `https://${bucket}.s3.${awsConfig.region}.amazonaws.com/${key}`;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      logger.error({ err: errorMessage, key }, 'AWS S3 buffer upload failed, falling back to local storage');
    }
  }

  // Fallback: Save buffer to local uploads directory
  const uploadsBaseDir = path.join(__dirname, '..', '..', 'uploads');
  const targetDir = path.join(uploadsBaseDir, folderName);
  
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  const targetPath = path.join(targetDir, fileName);
  fs.writeFileSync(targetPath, buffer);

  return `/uploads/${folderName}/${fileName}`;
}
