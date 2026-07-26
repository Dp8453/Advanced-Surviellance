import { env } from './env';

export const awsConfig = {
  accessKeyId: env.AWS_ACCESS_KEY_ID,
  secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
  bucketName: env.AWS_S3_BUCKET_NAME,
  region: env.AWS_REGION || 'us-east-1',
  isConfigured: !!(
    env.AWS_ACCESS_KEY_ID &&
    env.AWS_SECRET_ACCESS_KEY &&
    env.AWS_S3_BUCKET_NAME
  ),
};
