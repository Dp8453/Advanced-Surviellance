import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { jwtConfig } from '../config/jwt.config';
import { logger } from '../utils/logger';
import {
  ServerToClientEvents,
  ClientToServerEvents,
  InterServerEvents,
  SocketData,
} from '../types/socket.type';
import { socketManager, TypedServer } from './socketManager';
import { JwtPayload } from '../interfaces/express.interface';
import { systemHealthService } from '../services/systemHealthService';

export function setupSocketServer(httpServer: HttpServer): TypedServer {
  const io: TypedServer = new Server(httpServer, {
    cors: {
      origin: '*', // Allow all client development origins
      methods: ['GET', 'POST'],
      allowedHeaders: ['Authorization'],
    },
    pingTimeout: 20000,
    pingInterval: 25000,
  });

  // JWT Authentication Middleware for Socket Handshake
  io.use((socket: Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>, next) => {
    const authHeader = socket.handshake.auth?.token || socket.handshake.headers?.authorization;
    let token: string | undefined;

    if (authHeader) {
      if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
        token = authHeader.split(' ')[1];
      } else if (typeof authHeader === 'string') {
        token = authHeader;
      }
    }

    if (!token && socket.handshake.query?.token) {
      token = socket.handshake.query.token as string;
    }

    if (!token) {
      logger.warn({ socketId: socket.id }, '[Socket.IO Auth] Connection rejected: Security token missing');
      return next(new Error('Authentication error: Access token missing'));
    }

    try {
      const decoded = jwt.verify(token, jwtConfig.secret) as JwtPayload;
      socket.data.user = {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role,
      };
      next();
    } catch (err: unknown) {
      logger.warn({ socketId: socket.id }, '[Socket.IO Auth] Connection rejected: Invalid security token');
      return next(new Error('Authentication error: Invalid security token'));
    }
  });

  // Connection Event Handler
  io.on('connection', (socket: Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>) => {
    const user = socket.data.user;
    logger.info({ socketId: socket.id, userId: user.id, role: user.role }, `[Socket.IO] Client connected`);

    // Register user session with role tracking
    socketManager.registerUserSession(user.id, socket.id, user.role);

    // Default Room Joins
    const userRoom = `user:${user.id}`;
    const roleRoom = `role:${user.role}`;
    socket.join(userRoom);
    socket.join(roleRoom);

    // Acknowledge connection to client
    socket.emit('connect_acknowledged', {
      socketId: socket.id,
      user,
    });

    // Broadcast immediate telemetry update on connection
    systemHealthService.compileAndBroadcastHealth().catch(() => {});

    // Room Join Event Handler
    socket.on('join_room', (room: string) => {
      if (typeof room === 'string' && room.trim().length > 0) {
        socket.join(room);
        logger.info({ socketId: socket.id, room }, `[Socket.IO] Socket joined room ${room}`);
        socket.emit('room_joined', { room });
      }
    });

    // Room Leave Event Handler
    socket.on('leave_room', (room: string) => {
      if (typeof room === 'string' && room.trim().length > 0) {
        socket.leave(room);
        logger.info({ socketId: socket.id, room }, `[Socket.IO] Socket left room ${room}`);
        socket.emit('room_left', { room });
      }
    });

    // Heartbeat Ping Handler
    socket.on('ping_request', () => {
      socket.emit('ping_response', { timestamp: Date.now() });
    });

    // Disconnect Event Handler
    socket.on('disconnect', (reason: string) => {
      logger.info({ socketId: socket.id, userId: user.id, reason }, `[Socket.IO] Client disconnected`);
      socketManager.removeUserSession(user.id, socket.id);
      systemHealthService.compileAndBroadcastHealth().catch(() => {});
    });
  });

  socketManager.init(io);

  // Start periodic 5-second operational health broadcast ticker
  systemHealthService.startHealthBroadcastTicker(5000);

  return io;
}
