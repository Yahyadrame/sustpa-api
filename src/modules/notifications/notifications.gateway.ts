import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';

// ─── Types ────────────────────────────────────────────────────
interface SocketData {
  userId: string;
}

interface PingPayload {
  clientTime?: number;
}

// ✅ NOUVEAU — type strict pour handshake.auth
interface SocketHandshakeAuth {
  token?: string;
}

const userSockets = new Map<string, Set<string>>();

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL ?? 'http://localhost:3000',
    credentials: true,
  },
  namespace: '/notifications',
})
export class NotificationsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(NotificationsGateway.name);

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  // ─── Connexion client ─────────────────────────────────────
  async handleConnection(client: Socket) {
    try {
      const token = this.extractTokenFromSocket(client);

      if (!token) {
        this.logger.warn(`Token manquant — déconnexion ${client.id}`);
        client.disconnect();
        return;
      }

      const payload = this.jwt.verify<{ sub: string; email: string }>(token, {
        secret: this.config.getOrThrow('JWT_SECRET'),
      });

      const socketData: SocketData = { userId: payload.sub };
      Object.assign(client.data, socketData);

      if (!userSockets.has(payload.sub)) {
        userSockets.set(payload.sub, new Set());
      }
      userSockets.get(payload.sub)!.add(client.id);

      await client.join(`user:${payload.sub}`);

      this.logger.log(
        `Client connecté — userId: ${payload.sub} socketId: ${client.id}`,
      );
    } catch {
      this.logger.warn(`Token WebSocket invalide — déconnexion ${client.id}`);
      client.disconnect();
    }
  }

  // ─── Déconnexion client ───────────────────────────────────
  handleDisconnect(client: Socket) {
    const data = client.data as Partial<SocketData>;
    const userId = data.userId;

    if (userId) {
      userSockets.get(userId)?.delete(client.id);
      if (userSockets.get(userId)?.size === 0) {
        userSockets.delete(userId);
      }
    }
    this.logger.log(`Client déconnecté — socketId: ${client.id}`);
  }

  // ─── Helper : extraction token ────────────────────────────
  private extractTokenFromSocket(client: Socket): string | null {
    // Priorité 1 : cookie httpOnly "access_token"
    const cookieHeader = client.handshake.headers.cookie;
    if (cookieHeader) {
      const token = this.parseCookie(cookieHeader, 'access_token');
      if (token) return token;
    }

    // ✅ CORRIGÉ — cast explicite vers SocketHandshakeAuth
    // pour éviter l'unsafe assignment sur `any`
    const auth = client.handshake.auth as SocketHandshakeAuth;
    const authToken = auth.token;
    if (typeof authToken === 'string' && authToken.length > 0) {
      return authToken;
    }

    // Fallback : header Authorization
    const authHeader = client.handshake.headers.authorization;
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      return authHeader.replace('Bearer ', '').trim();
    }

    return null;
  }

  // ─── Helper : parse cookie string ────────────────────────
  private parseCookie(cookieStr: string, name: string): string | null {
    const match = cookieStr
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith(`${name}=`));

    if (!match) return null;
    const value = match.split('=')[1];
    return value ?? null;
  }

  // ─── Émettre vers un utilisateur ─────────────────────────
  emitToUser(userId: string, event: string, payload: Record<string, unknown>) {
    this.server.to(`user:${userId}`).emit(event, payload);
  }

  // ─── Broadcast ────────────────────────────────────────────
  broadcast(event: string, payload: Record<string, unknown>) {
    this.server.emit(event, payload);
  }

  // ─── Ping keepalive ───────────────────────────────────────
  @SubscribeMessage('ping')
  handlePing(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: PingPayload,
  ) {
    client.emit('pong', {
      serverTime: Date.now(),
      clientTime: body?.clientTime ?? null,
    });
  }
}
