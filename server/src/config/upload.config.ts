import path from 'path';

const uploadsBaseDir = path.join(__dirname, '..', '..', 'uploads');

export const uploadConfig = {
  baseDir: uploadsBaseDir,
  tempDir: path.join(uploadsBaseDir, 'temp'),
  videosDir: path.join(uploadsBaseDir, 'videos'),
  thumbnailsDir: path.join(uploadsBaseDir, 'thumbnails'),
  framesDir: path.join(uploadsBaseDir, 'frames'),
  maxFileSize: 50 * 1024 * 1024, // 50MB max upload size
  allowedMimeTypes: ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska', 'video/webm'],
};
