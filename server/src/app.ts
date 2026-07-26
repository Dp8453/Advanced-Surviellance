import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';

// Validate & load environment configuration early
import { serverConfig } from './config/server.config';
import { connectDB } from './config/db';
import apiRouter from './routes';
import { logger } from './utils/logger';
import { requestLogger } from './middleware/requestLogger';
import { AppError } from './utils/AppError';
import { errorHandler } from './middleware/errorHandler';
import { setupSwagger } from './config/swagger';
import { redisService } from './services/redisService';
import { setupSocketServer } from './socket/socketServer';

const app = express();
const PORT = serverConfig.port;

// Request Logging Middleware
app.use(requestLogger);

// Security Middlewares
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // Allow serving images/videos statically to client
}));

// CORS Configuration
app.use(cors({
  origin: '*', // Allow all client development origins
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Body Parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate Limiter to guard API endpoints
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // Limit each IP to 300 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests from this IP. Please try again later.' },
});
app.use('/api/', limiter);

// Serve uploads folder statically to allow download of videos & frames by client
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Connect to MongoDB Database
connectDB();

// API Endpoints & OpenAPI Documentation
setupSwagger(app);
app.use('/api', apiRouter);

// Health check endpoint with Redis status verification
app.get('/health', async (req, res) => {
  const redisHealth = await redisService.healthCheck();
  res.status(200).json({
    status: 'nominal',
    timestamp: new Date(),
    redis: redisHealth,
  });
});

// Unhandled route handler (404 Not Found)
app.all('*', (req, res, next) => {
  next(new AppError(`Cannot find ${req.originalUrl} on this server.`, 404));
});

// Centralized Global Error Handler
app.use(errorHandler);

// Listen
const server = app.listen(PORT, () => {
  logger.info(
    { port: PORT, mode: 'MERN Production Ready', docs: `http://localhost:${PORT}/api-docs` },
    `AI Surveillance server listening on port ${PORT}`
  );
});

// Attach Socket.IO Server
export const io = setupSocketServer(server);

// Graceful Shutdown Signals
const gracefulShutdown = async (signal: string) => {
  logger.info(`Received ${signal}. Initiating graceful shutdown of API server...`);
  server.close(async () => {
    logger.info('HTTP server closed.');
    await redisService.disconnect();
    process.exit(0);
  });
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

export default app;
