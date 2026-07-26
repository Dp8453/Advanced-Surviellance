import { Server } from 'socket.io';
import {
  ServerToClientEvents,
  ClientToServerEvents,
  InterServerEvents,
  SocketData,
} from '../types/socket.type';
import { logger } from '../utils/logger';

export type TypedServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

export class SocketManager {
  private io: TypedServer | null = null;
  private userSessionsMap: Map<string, Set<string>> = new Map();
  private userRolesMap: Map<string, string> = new Map();

  public init(io: TypedServer): void {
    this.io = io;
    logger.info('SocketManager initialized with active Socket.IO server instance.');
  }

  public registerUserSession(userId: string, socketId: string, role?: string): void {
    if (!this.userSessionsMap.has(userId)) {
      this.userSessionsMap.set(userId, new Set());
    }
    this.userSessionsMap.get(userId)!.add(socketId);
    if (role) {
      this.userRolesMap.set(socketId, role);
    }
    logger.debug({ userId, socketId, role }, '[SocketManager] User session registered');
  }

  public removeUserSession(userId: string, socketId: string): void {
    if (this.userSessionsMap.has(userId)) {
      const userSockets = this.userSessionsMap.get(userId)!;
      userSockets.delete(socketId);
      if (userSockets.size === 0) {
        this.userSessionsMap.delete(userId);
      }
    }
    this.userRolesMap.delete(socketId);
    logger.debug({ userId, socketId }, '[SocketManager] User session removed');
  }

  public getActiveUserSockets(userId: string): string[] {
    const socketsSet = this.userSessionsMap.get(userId);
    return socketsSet ? Array.from(socketsSet) : [];
  }

  public isUserConnected(userId: string): boolean {
    return this.userSessionsMap.has(userId) && this.userSessionsMap.get(userId)!.size > 0;
  }

  public getConnectedUsersCount(): number {
    return this.userSessionsMap.size;
  }

  public getConnectedSocketsCount(): number {
    return this.io?.engine?.clientsCount || 0;
  }

  public getOperatorsCount(): number {
    let operatorCount = 0;
    this.userRolesMap.forEach((role) => {
      if (role === 'admin' || role === 'operator') {
        operatorCount++;
      }
    });
    return operatorCount;
  }

  public emitToUser(userId: string, event: keyof ServerToClientEvents, data: any): void {
    if (this.io) {
      this.io.to(`user:${userId}`).emit(event as any, data);
    }
  }

  public emitToRole(role: string, event: keyof ServerToClientEvents, data: any): void {
    if (this.io) {
      this.io.to(`role:${role}`).emit(event as any, data);
    }
  }

  public emitToRoom(room: string, event: keyof ServerToClientEvents, data: any): void {
    if (this.io) {
      this.io.to(room).emit(event as any, data);
    }
  }

  public broadcast(event: keyof ServerToClientEvents, data: any): void {
    if (this.io) {
      this.io.emit(event as any, data);
    }
  }
}

export const socketManager = new SocketManager();
