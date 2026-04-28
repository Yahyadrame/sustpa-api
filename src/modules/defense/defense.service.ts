import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailerService } from '@nestjs-modules/mailer';
import { eq, and, desc, inArray } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { DRIZZLE_TOKEN } from '../../database/database.module';
import * as schema from '../../database/schemas/index';
import { defenses, juryMembers } from '../../database/schemas/jury.schema';
import { projects } from '../../database/schemas/projects.schema';
import { users } from '../../database/schemas/auth.schema';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationsGateway } from '../notifications/notifications.gateway';

import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import type { CreateDefenseDto } from './dto/create-defense.dto';
import type { GradeDefenseDto } from './dto/grade-defense.dto';
import type { AssignJuryDto } from './dto/assign-jury.dto';

type JuryRole = 'PRESIDENT' | 'RAPPORTEUR' | 'EXAMINATEUR' | 'ENCADRANT';

const MAX_JURY_MEMBERS = 6;

@Injectable()
export class DefenseService {
  constructor(
    @Inject(DRIZZLE_TOKEN)
    private readonly db: NodePgDatabase<typeof schema>,
    private readonly config: ConfigService,
    private readonly mailer: MailerService,
    private readonly notifService: NotificationsService,
    private readonly notifGateway: NotificationsGateway,
  ) {}

  // ─── Helper notification WebSocket ───────────────────────────────────────
  private async notifyUser(
    userId: string,
    title: string,
    message: string,
    entityId: string,
    type: 'SYSTEM' | 'VALIDATION' = 'SYSTEM',
  ) {
    const notif = await this.notifService.create({
      userId,
      title,
      message,
      type,
      entityType: 'defense',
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

  // ═══════════════════════════════════════════════════════════════════════════
  // CRÉER UNE SOUTENANCE
  // ═══════════════════════════════════════════════════════════════════════════

  async createDefense(actor: JwtPayload, dto: CreateDefenseDto) {
    if (!['RESPONSIBLE', 'ADMIN'].includes(actor.role)) {
      throw new ForbiddenException(
        'Seul le responsable peut planifier les soutenances',
      );
    }

    const [project] = await this.db
      .select()
      .from(projects)
      .where(eq(projects.id, dto.projectId))
      .limit(1);

    if (!project) throw new NotFoundException('Projet introuvable');

    // CORRECTION : seul le statut SOUMIS est accepté (conforme CDC)
    // EN_COURS = livrable final pas encore approuvé → soutenance prématurée
    if (project.status !== 'SOUMIS') {
      throw new BadRequestException(
        'Le projet doit être en statut SOUMIS pour être soutenu (livrable final approuvé requis)',
      );
    }

    const [existing] = await this.db
      .select()
      .from(defenses)
      .where(eq(defenses.projectId, dto.projectId))
      .limit(1);

    if (existing) {
      throw new BadRequestException(
        'Une soutenance existe déjà pour ce projet',
      );
    }

    const [defense] = await this.db
      .insert(defenses)
      .values({
        projectId: dto.projectId,
        scheduledAt: new Date(dto.scheduledAt),
        room: dto.room,
      })
      .returning();

    // Insérer l'encadrant automatiquement comme ENCADRANT dans le jury
    if (project.supervisorId) {
      await this.db.insert(juryMembers).values({
        defenseId: defense.id,
        teacherId: project.supervisorId,
        juryRole: 'ENCADRANT' as JuryRole,
      });

      await this.notifyUser(
        project.supervisorId,
        'Désigné encadrant du jury',
        `Vous êtes membre du jury (ENCADRANT) pour la soutenance du projet "${project.title}" le ${new Date(dto.scheduledAt).toLocaleDateString('fr-FR')} — Salle ${dto.room}`,
        defense.id,
      );

      const [supervisor] = await this.db
        .select()
        .from(users)
        .where(eq(users.id, project.supervisorId))
        .limit(1);

      if (supervisor) {
        await this.mailer.sendMail({
          to: supervisor.email,
          subject: `SUSTPA — Soutenance planifiée : ${project.title}`,
          html: `
            <p>Bonjour ${supervisor.firstName},</p>
            <p>Vous êtes membre du jury (encadrant) pour la soutenance suivante :</p>
            <table style="border-collapse:collapse;margin:16px 0">
              <tr><td style="padding:4px 12px 4px 0;font-weight:600">Projet :</td><td>${project.title}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;font-weight:600">Date :</td>
                <td>${new Date(dto.scheduledAt).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;font-weight:600">Heure :</td>
                <td>${new Date(dto.scheduledAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;font-weight:600">Salle :</td><td>${dto.room}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;font-weight:600">Rôle :</td><td>Encadrant</td></tr>
            </table>
          `,
        });
      }
    }

    // Notification + email à l'étudiant
    await this.notifyUser(
      project.studentId,
      'Soutenance planifiée',
      `Votre soutenance est fixée au ${new Date(dto.scheduledAt).toLocaleDateString('fr-FR')} — Salle ${dto.room}`,
      defense.id,
    );

    const [student] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, project.studentId))
      .limit(1);

    if (student) {
      await this.mailer.sendMail({
        to: student.email,
        subject: `SUSTPA — Soutenance planifiée : ${project.title}`,
        html: `
          <p>Bonjour ${student.firstName},</p>
          <p>Votre soutenance a été planifiée :</p>
          <table style="border-collapse:collapse;margin:16px 0">
            <tr><td style="padding:4px 12px 4px 0;font-weight:600">Projet :</td><td>${project.title}</td></tr>
            <tr><td style="padding:4px 12px 4px 0;font-weight:600">Date :</td>
              <td>${new Date(dto.scheduledAt).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</td></tr>
            <tr><td style="padding:4px 12px 4px 0;font-weight:600">Heure :</td>
              <td>${new Date(dto.scheduledAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</td></tr>
            <tr><td style="padding:4px 12px 4px 0;font-weight:600">Salle :</td><td>${dto.room}</td></tr>
          </table>
        `,
      });
    }

    return defense;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // LISTER
  // ═══════════════════════════════════════════════════════════════════════════

  async findAllDefenses(actor: JwtPayload) {
    if (actor.role === 'STUDENT') {
      const studentProjects = await this.db
        .select({ id: projects.id })
        .from(projects)
        .where(eq(projects.studentId, actor.sub));

      if (studentProjects.length === 0) return [];

      // CORRECTION : inArray sur TOUS les projets de l'étudiant
      const projectIds = studentProjects.map((p) => p.id);

      return this.db
        .select()
        .from(defenses)
        .where(inArray(defenses.projectId, projectIds))
        .orderBy(desc(defenses.scheduledAt));
    }

    if (actor.role === 'JURY_MEMBER') {
      const juries = await this.db
        .select({ defenseId: juryMembers.defenseId })
        .from(juryMembers)
        .where(eq(juryMembers.teacherId, actor.sub));

      if (juries.length === 0) return [];

      // CORRECTION : inArray sur TOUTES les soutenances du jury member
      const defenseIds = juries.map((j) => j.defenseId);

      return this.db
        .select()
        .from(defenses)
        .where(inArray(defenses.id, defenseIds))
        .orderBy(desc(defenses.scheduledAt));
    }

    return this.db.select().from(defenses).orderBy(desc(defenses.scheduledAt));
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // DÉTAIL
  // ═══════════════════════════════════════════════════════════════════════════

  async findDefenseById(actor: JwtPayload, id: string) {
    const [defense] = await this.db
      .select()
      .from(defenses)
      .where(eq(defenses.id, id))
      .limit(1);

    if (!defense) throw new NotFoundException('Soutenance introuvable');

    const jury = await this.db
      .select({
        id: juryMembers.id,
        teacherId: juryMembers.teacherId,
        juryRole: juryMembers.juryRole,
        grade: juryMembers.grade,
        comment: juryMembers.comment,
        teacher: {
          firstName: users.firstName,
          lastName: users.lastName,
          email: users.email,
        },
      })
      .from(juryMembers)
      .leftJoin(users, eq(juryMembers.teacherId, users.id))
      .where(eq(juryMembers.defenseId, id));

    const [project] = await this.db
      .select()
      .from(projects)
      .where(eq(projects.id, defense.projectId))
      .limit(1);

    return { ...defense, jury, project };
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // AFFECTER LE JURY
  // ═══════════════════════════════════════════════════════════════════════════

  async assignJury(actor: JwtPayload, defenseId: string, dto: AssignJuryDto) {
    if (!['RESPONSIBLE', 'ADMIN'].includes(actor.role)) {
      throw new ForbiddenException('Rôle insuffisant');
    }

    const [defense] = await this.db
      .select()
      .from(defenses)
      .where(eq(defenses.id, defenseId))
      .limit(1);

    if (!defense) throw new NotFoundException('Soutenance introuvable');

    if (!defense.scheduledAt) {
      throw new BadRequestException('La date de soutenance est manquante');
    }

    const [project] = await this.db
      .select()
      .from(projects)
      .where(eq(projects.id, defense.projectId))
      .limit(1);

    if (!project) throw new NotFoundException('Projet lié introuvable');

    // L'encadrant est déjà dans le jury — le bloquer dans le DTO
    if (project.supervisorId) {
      const supervisorInDto = dto.members.find(
        (m) => m.teacherId === project.supervisorId,
      );
      if (supervisorInDto) {
        throw new BadRequestException(
          "L'encadrant est déjà membre du jury automatiquement — retirez-le de la liste",
        );
      }
    }

    const uniqueIds = new Set(dto.members.map((m) => m.teacherId));
    if (uniqueIds.size !== dto.members.length) {
      throw new BadRequestException(
        "Un enseignant ne peut avoir qu'un seul rôle dans le jury",
      );
    }

    const presidents = dto.members.filter((m) => m.juryRole === 'PRESIDENT');
    if (presidents.length !== 1) {
      throw new BadRequestException(
        'Le jury doit avoir exactement 1 président',
      );
    }

    if (dto.members.length > MAX_JURY_MEMBERS - 1) {
      throw new BadRequestException(
        `Maximum ${MAX_JURY_MEMBERS - 1} membres explicites (encadrant déjà inclus)`,
      );
    }

    // Supprimer uniquement les membres NON-ENCADRANT
    const existingMembers = await this.db
      .select()
      .from(juryMembers)
      .where(eq(juryMembers.defenseId, defenseId));

    for (const m of existingMembers) {
      if (m.juryRole !== 'ENCADRANT') {
        await this.db.delete(juryMembers).where(eq(juryMembers.id, m.id));
      }
    }

    // Insérer les nouveaux membres + notification + email (CDC section 4.4)
    for (const member of dto.members) {
      await this.db.insert(juryMembers).values({
        defenseId,
        teacherId: member.teacherId,
        juryRole: member.juryRole as JuryRole,
      });

      const roleLabel =
        member.juryRole === 'PRESIDENT'
          ? 'Président'
          : member.juryRole === 'RAPPORTEUR'
            ? 'Rapporteur'
            : 'Examinateur';

      await this.notifyUser(
        member.teacherId,
        'Désigné membre du jury',
        `Vous avez été désigné ${roleLabel} pour une soutenance le ${new Date(defense.scheduledAt).toLocaleDateString('fr-FR')}`,
        defenseId,
      );

      // CORRECTION : email à chaque membre du jury (manquait complètement)
      const [teacher] = await this.db
        .select()
        .from(users)
        .where(eq(users.id, member.teacherId))
        .limit(1);

      if (teacher) {
        await this.mailer.sendMail({
          to: teacher.email,
          subject: `SUSTPA — Désigné membre du jury`,
          html: `
            <p>Bonjour ${teacher.firstName},</p>
            <p>Vous avez été désigné <strong>${roleLabel}</strong> du jury pour la soutenance suivante :</p>
            <table style="border-collapse:collapse;margin:16px 0">
              <tr><td style="padding:4px 12px 4px 0;font-weight:600">Projet :</td><td>${project.title}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;font-weight:600">Date :</td>
                <td>${new Date(defense.scheduledAt).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;font-weight:600">Heure :</td>
                <td>${new Date(defense.scheduledAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;font-weight:600">Salle :</td><td>${defense.room}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;font-weight:600">Rôle :</td><td>${roleLabel}</td></tr>
            </table>
          `,
        });
      }
    }

    return {
      message: `Jury constitué — ${dto.members.length} membre(s) affecté(s) + encadrant`,
    };
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // NOTER
  // ═══════════════════════════════════════════════════════════════════════════

  async gradeDefense(
    actor: JwtPayload,
    defenseId: string,
    dto: GradeDefenseDto,
  ) {
    if (!['JURY_MEMBER', 'RESPONSIBLE', 'ADMIN'].includes(actor.role)) {
      throw new ForbiddenException('Rôle insuffisant');
    }

    const [defense] = await this.db
      .select()
      .from(defenses)
      .where(eq(defenses.id, defenseId))
      .limit(1);

    if (!defense) throw new NotFoundException('Soutenance introuvable');

    // ─── JURY_MEMBER : note individuelle ────────────────────────────────────
    if (actor.role === 'JURY_MEMBER') {
      const [juryEntry] = await this.db
        .select()
        .from(juryMembers)
        .where(
          and(
            eq(juryMembers.defenseId, defenseId),
            eq(juryMembers.teacherId, actor.sub),
          ),
        )
        .limit(1);

      if (!juryEntry) {
        throw new ForbiddenException(
          "Vous n'êtes pas membre du jury de cette soutenance",
        );
      }

      await this.db
        .update(juryMembers)
        .set({ grade: dto.grade, comment: dto.comment })
        .where(
          and(
            eq(juryMembers.defenseId, defenseId),
            eq(juryMembers.teacherId, actor.sub),
          ),
        );

      // CORRECTION : récupérer tous les membres puis filtrer les noteurs
      // L'ENCADRANT est exclu du calcul — il est membre mais ne vote pas
      const allMembers = await this.db
        .select({ grade: juryMembers.grade, juryRole: juryMembers.juryRole })
        .from(juryMembers)
        .where(eq(juryMembers.defenseId, defenseId));

      const votingMembers = allMembers.filter(
        (m) => m.juryRole !== 'ENCADRANT',
      );
      const allGraded =
        votingMembers.length > 0 &&
        votingMembers.every((m) => m.grade !== null);

      if (allGraded) {
        const avg =
          votingMembers.reduce((sum, m) => sum + (m.grade ?? 0), 0) /
          votingMembers.length;
        const finalGrade = Math.round(avg * 100) / 100;

        await this.db
          .update(defenses)
          .set({ finalGrade, updatedAt: new Date() })
          .where(eq(defenses.id, defenseId));

        // CORRECTION : récupérer le projet une seule fois pour update + notif
        const [project] = await this.db
          .select()
          .from(projects)
          .where(eq(projects.id, defense.projectId))
          .limit(1);

        if (project) {
          await this.db
            .update(projects)
            .set({ status: 'SOUTENU', updatedAt: new Date() })
            .where(eq(projects.id, defense.projectId));

          await this.notifyUser(
            project.studentId,
            'Note de soutenance disponible',
            `Tous les membres du jury ont noté. Votre note finale calculée est : ${finalGrade}/20`,
            defenseId,
            'VALIDATION',
          );
        }
      }

      return { message: 'Note individuelle enregistrée' };
    }

    // ─── RESPONSIBLE / ADMIN : note finale manuelle ─────────────────────────
    await this.db
      .update(defenses)
      .set({
        finalGrade: dto.grade,
        remarks: dto.remarks,
        updatedAt: new Date(),
      })
      .where(eq(defenses.id, defenseId));

    // CORRECTION : récupérer le projet une seule fois
    const [project] = await this.db
      .select()
      .from(projects)
      .where(eq(projects.id, defense.projectId))
      .limit(1);

    if (project) {
      await this.db
        .update(projects)
        .set({ status: 'SOUTENU', updatedAt: new Date() })
        .where(eq(projects.id, defense.projectId));

      await this.notifyUser(
        project.studentId,
        'Note de soutenance disponible',
        `Votre note finale officielle est : ${dto.grade}/20`,
        defenseId,
        'VALIDATION',
      );
    }

    return { message: 'Note enregistrée' };
  }
}
