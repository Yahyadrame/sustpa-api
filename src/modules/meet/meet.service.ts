import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailerService } from '@nestjs-modules/mailer';
import { eq, and, desc } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { v4 as uuidv4 } from 'uuid';

import { DRIZZLE_TOKEN } from '../../database/database.module';
import * as schema from '../../database/schemas/index';
import { meetSessions } from '../../database/schemas/communications.schema';
import { projects } from '../../database/schemas/projects.schema';
import { users } from '../../database/schemas/auth.schema';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationsGateway } from '../notifications/notifications.gateway';

import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import type { CreateSessionDto } from './dto/create-session.dto';
import type { UpdateSessionDto } from './dto/update-session.dto';

function generateMeetLink(sessionId: string): string {
  const token = uuidv4().replace(/-/g, '').substring(0, 12);
  return `https://meet.jit.si/SUSTPA-${token}-${sessionId.substring(0, 8)}`;
}

const TEACHER_ROLES = ['TEACHER', 'RESPONSIBLE'] as const;

@Injectable()
export class MeetService {
  constructor(
    @Inject(DRIZZLE_TOKEN)
    private readonly db: NodePgDatabase<typeof schema>,
    private readonly config: ConfigService,
    private readonly mailer: MailerService,
    private readonly notifService: NotificationsService,
    private readonly notifGateway: NotificationsGateway,
  ) {}

  // ─── Helper notification ──────────────────────────────────
  private async notifyUser(
    userId: string,
    title: string,
    message: string,
    entityId: string,
  ) {
    const notif = await this.notifService.create({
      userId,
      title,
      message,
      type: 'MEET',
      entityType: 'meet_session',
      entityId,
    });
    this.notifGateway.emitToUser(userId, 'notification:new', {
      id: notif.id,
      title: notif.title,
      message: notif.message,
      type: notif.type,
      createdAt: notif.createdAt,
    });
  }

  // ─── Créer une session ────────────────────────────────────
  async createSession(actor: JwtPayload, dto: CreateSessionDto) {
    if (!(TEACHER_ROLES as readonly string[]).includes(actor.role)) {
      throw new ForbiddenException(
        'Seuls les encadrants peuvent créer des sessions',
      );
    }

    const [project] = await this.db
      .select()
      .from(projects)
      .where(eq(projects.id, dto.projectId))
      .limit(1);

    if (!project) throw new NotFoundException('Projet introuvable');

    // CORRECTION : vérification supervisorId pour TEACHER ET RESPONSIBLE
    // Un RESPONSIBLE ne peut créer une session que sur ses projets encadrés
    if (project.supervisorId !== actor.sub) {
      throw new ForbiddenException("Vous n'êtes pas l'encadrant de ce projet");
    }

    const meetingLink = generateMeetLink(uuidv4());

    const [session] = await this.db
      .insert(meetSessions)
      .values({
        projectId: dto.projectId,
        supervisorId: actor.sub,
        studentId: dto.studentId,
        title: dto.title,
        agenda: dto.agenda,
        meetingLink,
        scheduledAt: new Date(dto.scheduledAt),
        durationMin: dto.durationMin,
        isConfirmed: false,
      })
      .returning();

    const [student] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, dto.studentId))
      .limit(1);

    const [supervisor] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, actor.sub))
      .limit(1);

    if (student) {
      await this.notifyUser(
        student.id,
        'Nouvelle session Meet planifiée',
        `${supervisor?.firstName ?? 'Votre encadrant'} a planifié une session le ${new Date(dto.scheduledAt).toLocaleDateString('fr-FR')} à ${new Date(dto.scheduledAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`,
        session.id,
      );

      await this.mailer.sendMail({
        to: student.email,
        subject: `SUSTPA — Session Meet : ${dto.title}`,
        html: `
          <p>Bonjour ${student.firstName},</p>
          <p>Une session de suivi a été planifiée par votre encadrant.</p>
          <table style="border-collapse:collapse;margin:16px 0">
            <tr><td style="padding:4px 12px 4px 0;font-weight:600">Titre :</td><td>${dto.title}</td></tr>
            <tr><td style="padding:4px 12px 4px 0;font-weight:600">Date :</td>
              <td>${new Date(dto.scheduledAt).toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</td></tr>
            <tr><td style="padding:4px 12px 4px 0;font-weight:600">Heure :</td>
              <td>${new Date(dto.scheduledAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</td></tr>
            <tr><td style="padding:4px 12px 4px 0;font-weight:600">Durée :</td><td>${dto.durationMin} minutes</td></tr>
            ${dto.agenda ? `<tr><td style="padding:4px 12px 4px 0;font-weight:600">Ordre du jour :</td><td>${dto.agenda}</td></tr>` : ''}
          </table>
          <a href="${meetingLink}" style="display:inline-block;background:#2563eb;color:white;padding:10px 24px;border-radius:8px;text-decoration:none;font-weight:600">
            Rejoindre la session
          </a>
          <p style="margin-top:16px;font-size:0.85rem;color:#64748b">
            Veuillez confirmer votre disponibilité en vous connectant sur SUSTPA.
          </p>
        `,
      });
    }

    return session;
  }

  // ─── Lister les sessions ──────────────────────────────────
  async findAllSessions(actor: JwtPayload) {
    if (actor.role === 'STUDENT') {
      return this.db
        .select()
        .from(meetSessions)
        .where(eq(meetSessions.studentId, actor.sub))
        .orderBy(desc(meetSessions.scheduledAt));
    }

    if (actor.role === 'TEACHER') {
      return this.db
        .select()
        .from(meetSessions)
        .where(eq(meetSessions.supervisorId, actor.sub))
        .orderBy(desc(meetSessions.scheduledAt));
    }

    // RESPONSIBLE et ADMIN : vue globale
    return this.db
      .select()
      .from(meetSessions)
      .orderBy(desc(meetSessions.scheduledAt));
  }

  // ─── Détail d'une session ─────────────────────────────────
  async findSessionById(actor: JwtPayload, id: string) {
    const [session] = await this.db
      .select()
      .from(meetSessions)
      .where(eq(meetSessions.id, id))
      .limit(1);

    if (!session) throw new NotFoundException('Session introuvable');

    const isParticipant =
      session.supervisorId === actor.sub || session.studentId === actor.sub;

    if (!['RESPONSIBLE', 'ADMIN'].includes(actor.role) && !isParticipant) {
      throw new ForbiddenException('Accès refusé');
    }

    return session;
  }

  // ─── Confirmer disponibilité (étudiant) ───────────────────
  async confirmSession(actor: JwtPayload, id: string) {
    if (actor.role !== 'STUDENT') {
      throw new ForbiddenException("Seul l'étudiant confirme sa disponibilité");
    }

    const [session] = await this.db
      .select()
      .from(meetSessions)
      .where(
        and(eq(meetSessions.id, id), eq(meetSessions.studentId, actor.sub)),
      )
      .limit(1);

    if (!session)
      throw new NotFoundException('Session introuvable ou accès refusé');

    await this.db
      .update(meetSessions)
      .set({ isConfirmed: true })
      .where(eq(meetSessions.id, id));

    const [student] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, actor.sub))
      .limit(1);

    await this.notifyUser(
      session.supervisorId,
      'Session confirmée',
      `${student?.firstName ?? "L'étudiant"} a confirmé sa disponibilité pour "${session.title}"`,
      id,
    );

    return { message: 'Disponibilité confirmée' };
  }

  // ─── Saisir le compte-rendu (encadrant) ───────────────────
  async submitReport(actor: JwtPayload, id: string, report: string) {
    if (!(TEACHER_ROLES as readonly string[]).includes(actor.role)) {
      throw new ForbiddenException(
        "Seul l'encadrant peut saisir le compte-rendu",
      );
    }

    if (!report?.trim()) {
      throw new BadRequestException('Le compte-rendu ne peut pas être vide');
    }

    const [session] = await this.db
      .select()
      .from(meetSessions)
      .where(
        and(eq(meetSessions.id, id), eq(meetSessions.supervisorId, actor.sub)),
      )
      .limit(1);

    if (!session)
      throw new NotFoundException('Session introuvable ou accès refusé');

    const [updated] = await this.db
      .update(meetSessions)
      .set({ report, archivedAt: new Date() })
      .where(eq(meetSessions.id, id))
      .returning();

    await this.notifyUser(
      session.studentId,
      'Compte-rendu disponible',
      `Le compte-rendu de la session "${session.title}" a été déposé`,
      id,
    );

    return updated;
  }

  // ─── Mettre à jour une session (encadrant) ────────────────
  async updateSession(actor: JwtPayload, id: string, dto: UpdateSessionDto) {
    if (!(TEACHER_ROLES as readonly string[]).includes(actor.role)) {
      throw new ForbiddenException('Rôle insuffisant');
    }

    const [session] = await this.db
      .select()
      .from(meetSessions)
      .where(
        and(eq(meetSessions.id, id), eq(meetSessions.supervisorId, actor.sub)),
      )
      .limit(1);

    if (!session)
      throw new NotFoundException('Session introuvable ou accès refusé');

    const [updated] = await this.db
      .update(meetSessions)
      .set({
        ...dto,
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : undefined,
        durationMin: dto.durationMin ?? undefined,
      })
      .where(eq(meetSessions.id, id))
      .returning();

    return updated;
  }

  // ─── Annuler / supprimer une session ─────────────────────
  async deleteSession(actor: JwtPayload, id: string) {
    if (!['TEACHER', 'RESPONSIBLE', 'ADMIN'].includes(actor.role)) {
      throw new ForbiddenException('Rôle insuffisant');
    }

    // CORRECTION : vérifier que l'acteur est bien le superviseur de la session
    // Un TEACHER ne peut supprimer que ses propres sessions
    if (actor.role !== 'ADMIN') {
      const [session] = await this.db
        .select()
        .from(meetSessions)
        .where(
          and(
            eq(meetSessions.id, id),
            eq(meetSessions.supervisorId, actor.sub),
          ),
        )
        .limit(1);

      if (!session)
        throw new NotFoundException('Session introuvable ou accès refusé');
    }

    await this.db.delete(meetSessions).where(eq(meetSessions.id, id));

    return { message: 'Session supprimée' };
  }
}
