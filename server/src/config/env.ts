import { z } from 'zod';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(5000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI environment variable is required'),
  JWT_SECRET: z.string().min(1, 'JWT_SECRET environment variable is required'),
  JWT_REFRESH_SECRET: z.string().optional().default(process.env.JWT_SECRET || 'antigravity_surveillance_refresh_token_sec_key'),
  
  // Optional cloud integration variables
  GEMINI_API_KEY: z.string().optional().default(''),
  AWS_ACCESS_KEY_ID: z.string().optional().default(''),
  AWS_SECRET_ACCESS_KEY: z.string().optional().default(''),
  AWS_S3_BUCKET_NAME: z.string().optional().default(''),
  AWS_REGION: z.string().optional().default('us-east-1'),
  GOOGLE_MAPS_API_KEY: z.string().optional().default(''),
});

export type EnvConfig = z.infer<typeof envSchema>;

let env: EnvConfig;

try {
  env = envSchema.parse({
    ...process.env,
    MONGODB_URI: process.env.MONGODB_URI || process.env.MOGODB_URI,
  });
} catch (err: any) {
  console.error('================================================================');
  console.error('FATAL: ENVIRONMENT VARIABLE VALIDATION FAILURE');
  if (err.issues) {
    err.issues.forEach((issue: any) => {
      console.error(` - ${issue.path.join('.')}: ${issue.message}`);
    });
  } else {
    console.error(` - ${err.message}`);
  }
  console.error('================================================================');
  process.exit(1);
}

export { env };
