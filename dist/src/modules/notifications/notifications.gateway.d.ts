import { OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
interface PingPayload {
    clientTime?: number;
}
export declare class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
    private readonly jwt;
    private readonly config;
    server: Server;
    private readonly logger;
    constructor(jwt: JwtService, config: ConfigService);
    handleConnection(client: Socket): Promise<void>;
    handleDisconnect(client: Socket): void;
    private extractTokenFromSocket;
    private parseCookie;
    emitToUser(userId: string, event: string, payload: Record<string, unknown>): void;
    broadcast(event: string, payload: Record<string, unknown>): void;
    handlePing(client: Socket, body: PingPayload): void;
}
export {};
