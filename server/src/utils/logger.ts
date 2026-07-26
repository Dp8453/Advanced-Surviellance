import pino from 'pino';
import { serverConfig } from '../config/server.config';

export const logger = pino({
  level: serverConfig.logLevel,
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: {
    level: (label) => {
      return { level: label.toUpperCase() };
    },
  },
});
