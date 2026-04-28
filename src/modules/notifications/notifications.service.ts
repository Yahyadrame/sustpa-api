import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { eq, and, desc, count } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { DRIZZLE_TOKEN } from '../../database/database.module';
import * as schema from '../../database/schemas/index';
import { notifications } from '../../database/schemas/communications.schema';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';

export type NotificationType = 'DEADLINE' | 'VALIDATION' | 'MEET' | 'SYSTEM';

export interface CreateNotificationPayload {
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  entityType?: string;
  entityId?: string;
}

@Injectable()
export class NotificationsService {
  constructor(
    @Inject(DRIZZLE_TOKEN)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  // ─── Créer une notification ───────────────────────────────
  async create(payload: CreateNotificationPayload) {
    const [notif] = await this.db
      .insert(notifications)
      .values({
        userId: payload.userId,
        title: payload.title,
        message: payload.message,
        type: payload.type,
        entityType: payload.entityType,
        entityId: payload.entityId,
        isRead: false,
      })
      .returning();

    return notif;
  }

  // ─── Lister les notifications de l'utilisateur ───────────
  async findAll(actor: JwtPayload) {
    return this.db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, actor.sub))
      .orderBy(desc(notifications.createdAt))
      .limit(50);
  }

  // ─── Compter les non lues ─────────────────────────────────
  async countUnread(userId: string): Promise<number> {
    const [{ value }] = await this.db
      .select({ value: count() })
      .from(notifications)
      .where(
        and(eq(notifications.userId, userId), eq(notifications.isRead, false)),
      );

    return Number(value);
  }

  // ─── Marquer comme lue ────────────────────────────────────
  async markAsRead(actor: JwtPayload, id: string) {
    const [notif] = await this.db
      .select()
      .from(notifications)
      .where(eq(notifications.id, id))
      .limit(1);

    if (!notif) throw new NotFoundException('Notification introuvable');
    if (notif.userId !== actor.sub)
      throw new ForbiddenException('Accès refusé');

    await this.db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.id, id));

    return { message: 'Marquée comme lue' };
  }

  // ─── Tout marquer comme lu ────────────────────────────────
  async markAllAsRead(actor: JwtPayload) {
    await this.db
      .update(notifications)
      .set({ isRead: true })
      .where(
        and(
          eq(notifications.userId, actor.sub),
          eq(notifications.isRead, false),
        ),
      );

    return { message: 'Toutes les notifications marquées comme lues' };
  }

  // ─── Supprimer une notification ───────────────────────────
  async remove(actor: JwtPayload, id: string) {
    const [notif] = await this.db
      .select()
      .from(notifications)
      .where(eq(notifications.id, id))
      .limit(1);

    if (!notif) throw new NotFoundException('Notification introuvable');
    if (notif.userId !== actor.sub)
      throw new ForbiddenException('Accès refusé');

    await this.db.delete(notifications).where(eq(notifications.id, id));

    return { message: 'Notification supprimée' };
  }
}
