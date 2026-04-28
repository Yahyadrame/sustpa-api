"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var NotificationsGateway_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationsGateway = void 0;
const websockets_1 = require("@nestjs/websockets");
const socket_io_1 = require("socket.io");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const common_1 = require("@nestjs/common");
const userSockets = new Map();
let NotificationsGateway = NotificationsGateway_1 = class NotificationsGateway {
    jwt;
    config;
    server;
    logger = new common_1.Logger(NotificationsGateway_1.name);
    constructor(jwt, config) {
        this.jwt = jwt;
        this.config = config;
    }
    async handleConnection(client) {
        try {
            const token = this.extractTokenFromSocket(client);
            if (!token) {
                this.logger.warn(`Token manquant — déconnexion ${client.id}`);
                client.disconnect();
                return;
            }
            const payload = this.jwt.verify(token, {
                secret: this.config.getOrThrow('JWT_SECRET'),
            });
            const socketData = { userId: payload.sub };
            Object.assign(client.data, socketData);
            if (!userSockets.has(payload.sub)) {
                userSockets.set(payload.sub, new Set());
            }
            userSockets.get(payload.sub).add(client.id);
            await client.join(`user:${payload.sub}`);
            this.logger.log(`Client connecté — userId: ${payload.sub} socketId: ${client.id}`);
        }
        catch {
            this.logger.warn(`Token WebSocket invalide — déconnexion ${client.id}`);
            client.disconnect();
        }
    }
    handleDisconnect(client) {
        const data = client.data;
        const userId = data.userId;
        if (userId) {
            userSockets.get(userId)?.delete(client.id);
            if (userSockets.get(userId)?.size === 0) {
                userSockets.delete(userId);
            }
        }
        this.logger.log(`Client déconnecté — socketId: ${client.id}`);
    }
    extractTokenFromSocket(client) {
        const cookieHeader = client.handshake.headers.cookie;
        if (cookieHeader) {
            const token = this.parseCookie(cookieHeader, 'access_token');
            if (token)
                return token;
        }
        const auth = client.handshake.auth;
        const authToken = auth.token;
        if (typeof authToken === 'string' && authToken.length > 0) {
            return authToken;
        }
        const authHeader = client.handshake.headers.authorization;
        if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
            return authHeader.replace('Bearer ', '').trim();
        }
        return null;
    }
    parseCookie(cookieStr, name) {
        const match = cookieStr
            .split(';')
            .map((c) => c.trim())
            .find((c) => c.startsWith(`${name}=`));
        if (!match)
            return null;
        const value = match.split('=')[1];
        return value ?? null;
    }
    emitToUser(userId, event, payload) {
        this.server.to(`user:${userId}`).emit(event, payload);
    }
    broadcast(event, payload) {
        this.server.emit(event, payload);
    }
    handlePing(client, body) {
        client.emit('pong', {
            serverTime: Date.now(),
            clientTime: body?.clientTime ?? null,
        });
    }
};
exports.NotificationsGateway = NotificationsGateway;
__decorate([
    (0, websockets_1.WebSocketServer)(),
    __metadata("design:type", socket_io_1.Server)
], NotificationsGateway.prototype, "server", void 0);
__decorate([
    (0, websockets_1.SubscribeMessage)('ping'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [socket_io_1.Socket, Object]),
    __metadata("design:returntype", void 0)
], NotificationsGateway.prototype, "handlePing", null);
exports.NotificationsGateway = NotificationsGateway = NotificationsGateway_1 = __decorate([
    (0, websockets_1.WebSocketGateway)({
        cors: {
            origin: process.env.FRONTEND_URL ?? 'http://localhost:3000',
            credentials: true,
        },
        namespace: '/notifications',
    }),
    __metadata("design:paramtypes", [jwt_1.JwtService,
        config_1.ConfigService])
], NotificationsGateway);
//# sourceMappingURL=notifications.gateway.js.map