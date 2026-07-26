import { serverConfig } from './server.config';
import { dbConfig } from './db.config';
import { jwtConfig } from './jwt.config';
import { awsConfig } from './aws.config';
import { geminiConfig } from './gemini.config';
import { mapsConfig } from './maps.config';
import { uploadConfig } from './upload.config';
import { redisConfig } from './redis.config';

export const config = {
  server: serverConfig,
  db: dbConfig,
  jwt: jwtConfig,
  aws: awsConfig,
  gemini: geminiConfig,
  maps: mapsConfig,
  upload: uploadConfig,
  redis: redisConfig,
};

export {
  serverConfig,
  dbConfig,
  jwtConfig,
  awsConfig,
  geminiConfig,
  mapsConfig,
  uploadConfig,
  redisConfig,
};
