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
import { UpdateDefenseDto } from './dto/update-defense.dto';
import type { GradeDefenseDto } from './dto/grade-defense.dto';
import type { AssignJuryDto } from './dto/assign-jury.dto';

type JuryRole = 'PRESIDENT' | 'RAPPORTEUR' | 'EXAMINATEUR' | 'ENCADRANT';

const MAX_JURY_MEMBERS = 8;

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
    const defensesList = await this.db
      .select({
        defense: defenses,
        project: {
          id: projects.id,
          title: projects.title,
          type: projects.type,
        },
      })
      .from(defenses)
      .leftJoin(projects, eq(defenses.projectId, projects.id))
      .orderBy(desc(defenses.scheduledAt));

    const results = await Promise.all(
      defensesList.map(async (row) => {
        const jury = await this.db
          .select({
            id: juryMembers.id,
            teacherId: juryMembers.teacherId,
            juryRole: juryMembers.juryRole,
          })
          .from(juryMembers)
          .where(eq(juryMembers.defenseId, row.defense.id));

        return {
          ...row.defense,
          project: row.project,
          jury,
        };
      }),
    );

    // Apply filtering logic that was previously handled by the dynamic query builder
    let filteredResults = results;
    if (actor.role === 'STUDENT') {
      // Need student projects first to filter
      const studentProjects = await this.db
        .select({ id: projects.id })
        .from(projects)
        .where(eq(projects.studentId, actor.sub));
      const projectIds = studentProjects.map((p) => p.id);
      filteredResults = filteredResults.filter((r) =>
        projectIds.includes(r.projectId),
      );
    } else if (actor.role === 'JURY_MEMBER') {
      const juries = await this.db
        .select({ defenseId: juryMembers.defenseId })
        .from(juryMembers)
        .where(eq(juryMembers.teacherId, actor.sub));
      const defenseIds = juries.map((j) => j.defenseId);
      filteredResults = filteredResults.filter((r) =>
        defenseIds.includes(r.id),
      );
    }

    return filteredResults;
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

    const canManagePV = this.calculatePvPermissions(actor, project, jury);

    return { ...defense, jury, project, canManagePV };
  }

  private calculatePvPermissions(
    actor: JwtPayload,
    project: any,
    jury: any[],
  ): boolean {
    console.log('[AuthDebug] Actor:', actor.sub, actor.role);
    console.log('[AuthDebug] Jury:', JSON.stringify(jury));
    console.log('[AuthDebug] Project Supervisor:', project?.supervisorId);

    if (actor.role === 'ADMIN') return true;

    // President of the jury has access
    const isPresident = jury.some(
      (j) => j.teacherId === actor.sub && j.juryRole === 'PRESIDENT',
    );
    console.log('[AuthDebug] Is President:', isPresident);

    if (isPresident) return true;

    // Responsible of the project has access
    if (actor.role === 'RESPONSIBLE') {
      const isSupervisor = actor.sub === project?.supervisorId;
      console.log('[AuthDebug] Is Supervisor:', isSupervisor);
      return isSupervisor;
    }

    return false;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // MODIFIER LA PLANIFICATION
  // ═══════════════════════════════════════════════════════════════════════════

  async updateDefense(
    actor: JwtPayload,
    defenseId: string,
    dto: UpdateDefenseDto,
  ) {
    if (!['RESPONSIBLE', 'ADMIN'].includes(actor.role)) {
      throw new ForbiddenException(
        'Seul le responsable peut modifier la planification',
      );
    }

    const [defense] = await this.db
      .select()
      .from(defenses)
      .where(eq(defenses.id, defenseId))
      .limit(1);

    if (!defense) throw new NotFoundException('Soutenance introuvable');

    const updateData: any = { updatedAt: new Date() };
    if (dto.scheduledAt) updateData.scheduledAt = new Date(dto.scheduledAt);
    if (dto.room) updateData.room = dto.room;

    const [updated] = await this.db
      .update(defenses)
      .set(updateData)
      .where(eq(defenses.id, defenseId))
      .returning();

    const [project] = await this.db
      .select()
      .from(projects)
      .where(eq(projects.id, defense.projectId))
      .limit(1);

    if (project) {
      const dateFormatted = new Date(updated.scheduledAt!).toLocaleDateString(
        'fr-FR',
        { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
      );
      const timeFormatted = new Date(updated.scheduledAt!).toLocaleTimeString(
        'fr-FR',
        { hour: '2-digit', minute: '2-digit' },
      );
      const msg = `La soutenance du projet "${project.title}" a été reprogrammée : ${dateFormatted} à ${timeFormatted} en salle ${updated.room}`;

      await this.notifyUser(
        project.studentId,
        'Soutenance reprogrammée',
        msg,
        defenseId,
      );

      const [student] = await this.db
        .select()
        .from(users)
        .where(eq(users.id, project.studentId))
        .limit(1);
      if (student) {
        await this.mailer.sendMail({
          to: student.email,
          subject: `SUSTPA — Soutenance reprogrammée : ${project.title}`,
          html: `<p>Bonjour ${student.firstName},</p><p>Votre soutenance a été reprogrammée.</p><p><strong>Nouvelle planification :</strong><br/>${dateFormatted} à ${timeFormatted}<br/>Salle : ${updated.room}</p>`,
        });
      }

      if (project.supervisorId) {
        await this.notifyUser(
          project.supervisorId,
          'Soutenance reprogrammée',
          msg,
          defenseId,
        );

        const [supervisor] = await this.db
          .select()
          .from(users)
          .where(eq(users.id, project.supervisorId))
          .limit(1);
        if (supervisor) {
          await this.mailer.sendMail({
            to: supervisor.email,
            subject: `SUSTPA — Soutenance reprogrammée : ${project.title}`,
            html: `<p>Bonjour ${supervisor.firstName},</p><p>La soutenance du projet dont vous êtes encadrant a été reprogrammée.</p><p><strong>Nouvelle planification :</strong><br/>${dateFormatted} à ${timeFormatted}<br/>Salle : ${updated.room}</p>`,
          });
        }
      }
    }

    return updated;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // ASSIGNER LE JURY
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

    // Insérer les nouveaux membres + notification + email
    for (const member of dto.members) {
      await this.db.insert(juryMembers).values({
        defenseId,
        teacherId: member.teacherId,
        juryRole: member.juryRole,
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
    if (
      !['TEACHER', 'JURY_MEMBER', 'RESPONSIBLE', 'ADMIN'].includes(actor.role)
    ) {
      throw new ForbiddenException('Rôle insuffisant');
    }

    const [defense] = await this.db
      .select()
      .from(defenses)
      .where(eq(defenses.id, defenseId))
      .limit(1);

    if (!defense) throw new NotFoundException('Soutenance introuvable');

    if (
      actor.role === 'TEACHER' ||
      actor.role === 'JURY_MEMBER' ||
      actor.role === 'ADMIN'
    ) {
      if (actor.role === 'TEACHER' || actor.role === 'JURY_MEMBER') {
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

        if (!juryEntry || juryEntry.juryRole !== 'PRESIDENT') {
          throw new ForbiddenException(
            'Seul le président du jury peut saisir la note finale',
          );
        }
      }

      await this.db
        .update(defenses)
        .set({
          finalGrade: dto.grade,
          remarks: dto.grade !== undefined ? dto.remarks : undefined,
          updatedAt: new Date(),
        })
        .where(eq(defenses.id, defenseId));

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

      return { message: 'Note finale enregistrée' };
    }

    throw new ForbiddenException('Rôle insuffisant');
  }
} // ← accolade fermante de la classe DefenseService
