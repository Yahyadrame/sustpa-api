import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { eq, and, desc, count, inArray } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { DRIZZLE_TOKEN } from '../../database/database.module';
import * as schema from '../../database/schemas/index';
import {
  projects,
  milestones,
  projectSubjects,
  subjectApplications,
} from '../../database/schemas/projects.schema';
import { users } from '../../database/schemas/auth.schema';
import {
  teacherProfiles,
  studentProfiles,
} from '../../database/schemas/profiles.schema';
import { auditLogs } from '../../database/schemas/deliverables.schema';

import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import type { CreateProjectDto } from './dto/create-project.dto';
import type { UpdateProjectDto } from './dto/update-project.dto';
import type { CreateSubjectDto } from './dto/create-subject.dto';
import type { ApplySubjectDto } from './dto/apply-subject.dto';
import type { CreateMilestoneDto } from './dto/create-milestone.dto';
import type { AssignSupervisorDto } from './dto/assign-supervisor.dto';
import type { ReviewApplicationDto } from './dto/review-application.dto';

type StudentLevel =
  | 'LICENCE_1'
  | 'LICENCE_2'
  | 'LICENCE_3'
  | 'MASTER_1'
  | 'MASTER_2'
  | 'DOCTORAT';

type ResponsibleLevel = 'LICENCE' | 'MASTER' | 'DOCTORAL';
type ProjectType = 'PFE' | 'MEMOIRE' | 'THESE';

const PROJECT_TYPE_TO_RESPONSIBLE: Record<ProjectType, ResponsibleLevel> = {
  PFE: 'LICENCE',
  MEMOIRE: 'MASTER',
  THESE: 'DOCTORAL',
};

const RESPONSIBLE_TO_TYPES: Record<ResponsibleLevel, ProjectType[]> = {
  LICENCE: ['PFE'],
  MASTER: ['MEMOIRE'],
  DOCTORAL: ['THESE'],
};

const LEVEL_MAP: Record<ResponsibleLevel, StudentLevel[]> = {
  LICENCE: ['LICENCE_1', 'LICENCE_2', 'LICENCE_3'],
  MASTER: ['MASTER_1', 'MASTER_2'],
  DOCTORAL: ['DOCTORAT'],
};

const SUPERVISOR_ROLES = ['RESPONSIBLE', 'ADMIN'] as const;
const TEACHER_ROLES = ['TEACHER', 'RESPONSIBLE'] as const;

export interface ValidateSubjectPayload {
  action: 'APPROVE' | 'REJECT';
  reason?: string;
  supervisorId?: string;
}

@Injectable()
export class ProjectsService {
  constructor(
    @Inject(DRIZZLE_TOKEN)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  // ─── Audit ───────────────────────────────────────────────────────────────
  private async audit(
    actorId: string,
    action: string,
    entityType: string,
    entityId: string,
    metadata?: Record<string, unknown>,
  ) {
    await this.db.insert(auditLogs).values({
      actorId,
      action,
      entityType,
      entityId,
      metadata: metadata ? JSON.stringify(metadata) : null,
    });
  }

  // ─── Helpers RESPONSIBLE ─────────────────────────────────────────────────
  private async assertResponsibleScope(
    actorId: string,
    projectType: ProjectType,
  ): Promise<void> {
    const [profile] = await this.db
      .select({ responsibleLevel: teacherProfiles.responsibleLevel })
      .from(teacherProfiles)
      .where(eq(teacherProfiles.userId, actorId))
      .limit(1);

    if (!profile?.responsibleLevel) {
      throw new ForbiddenException('Niveau de responsabilité non défini');
    }

    const requiredLevel = PROJECT_TYPE_TO_RESPONSIBLE[projectType];
    if (profile.responsibleLevel !== requiredLevel) {
      throw new ForbiddenException(
        `Ce projet (${projectType}) est géré par le responsable niveau ${requiredLevel}`,
      );
    }
  }

  // ✅ NOUVEAU — Helper pour déterminer le type de projet depuis le projet
  private getProjectType(project: typeof projects.$inferSelect): ProjectType {
    // Logique basée sur le type stocké
    return project.type;
  }

  private async getResponsibleAllowedTypes(
    actorId: string,
  ): Promise<ProjectType[]> {
    const [profile] = await this.db
      .select({ responsibleLevel: teacherProfiles.responsibleLevel })
      .from(teacherProfiles)
      .where(eq(teacherProfiles.userId, actorId))
      .limit(1);

    if (!profile?.responsibleLevel) return [];

    return RESPONSIBLE_TO_TYPES[profile.responsibleLevel] ?? [];
  }

  // Helper : année académique courante
  private currentAcademicYear(): string {
    const now = new Date();
    const year = now.getFullYear();
    // On considère que l'année académique change en septembre
    const month = now.getMonth() + 1;
    return month >= 9 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PROJETS
  // ═══════════════════════════════════════════════════════════════════════════

  async createProject(actor: JwtPayload, dto: CreateProjectDto) {
    if (actor.role !== 'STUDENT') {
      throw new ForbiddenException(
        'Seuls les étudiants peuvent soumettre un projet',
      );
    }

    const existing = await this.db
      .select()
      .from(projects)
      .where(
        and(
          eq(projects.studentId, actor.sub),
          eq(projects.status, 'PROPOSITION'),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      throw new BadRequestException(
        'Vous avez déjà un projet en attente de validation',
      );
    }

    const [project] = await this.db
      .insert(projects)
      .values({ ...dto, studentId: actor.sub, status: 'PROPOSITION' })
      .returning();

    await this.audit(actor.sub, 'PROJECT_CREATED', 'project', project.id);
    return project;
  }

  async updateProject(actor: JwtPayload, id: string, dto: UpdateProjectDto) {
    const [project] = await this.db
      .select()
      .from(projects)
      .where(eq(projects.id, id))
      .limit(1);

    if (!project) throw new NotFoundException('Projet introuvable');

    if (actor.role === 'STUDENT') {
      if (project.studentId !== actor.sub)
        throw new ForbiddenException('Accès refusé');
      if (project.status !== 'PROPOSITION') {
        throw new BadRequestException(
          "Vous ne pouvez modifier un projet qu'en statut PROPOSITION",
        );
      }
    } else if (!(SUPERVISOR_ROLES as readonly string[]).includes(actor.role)) {
      throw new ForbiddenException('Rôle insuffisant');
    } else if (actor.role === 'RESPONSIBLE') {
      await this.assertResponsibleScope(
        actor.sub,
        this.getProjectType(project),
      );
    }

    const [updated] = await this.db
      .update(projects)
      .set({ ...dto, updatedAt: new Date() })
      .where(eq(projects.id, id))
      .returning();

    await this.audit(actor.sub, 'PROJECT_UPDATED', 'project', id, {
      changes: dto,
    });
    return updated;
  }

  async findAllProjects(actor: JwtPayload) {
    if (actor.role === 'STUDENT') {
      const studentProjects = await this.db
        .select()
        .from(projects)
        .where(eq(projects.studentId, actor.sub))
        .orderBy(desc(projects.createdAt));

      return Promise.all(
        studentProjects.map(async (project) => {
          const projectMilestones = await this.db
            .select()
            .from(milestones)
            .where(eq(milestones.projectId, project.id))
            .orderBy(milestones.order);

          return { ...project, milestones: projectMilestones };
        }),
      );
    }

    if (actor.role === 'TEACHER') {
      const teacherProjects = await this.db
        .select()
        .from(projects)
        .where(eq(projects.supervisorId, actor.sub))
        .orderBy(desc(projects.createdAt));

      return Promise.all(
        teacherProjects.map(async (project) => {
          const projectMilestones = await this.db
            .select()
            .from(milestones)
            .where(eq(milestones.projectId, project.id))
            .orderBy(milestones.order);

          return { ...project, milestones: projectMilestones };
        }),
      );
    }

    if (actor.role === 'RESPONSIBLE') {
      const [profile] = await this.db
        .select({ responsibleLevel: teacherProfiles.responsibleLevel })
        .from(teacherProfiles)
        .where(eq(teacherProfiles.userId, actor.sub))
        .limit(1);

      const levels: StudentLevel[] = profile?.responsibleLevel
        ? (LEVEL_MAP[profile.responsibleLevel] ?? [])
        : [];

      if (levels.length === 0) return [];

      const eligibleStudents = await this.db
        .select({ userId: studentProfiles.userId })
        .from(studentProfiles)
        .where(inArray(studentProfiles.level, levels));

      if (eligibleStudents.length === 0) return [];

      const eligibleIds = eligibleStudents.map((s) => s.userId);

      return this.db
        .select({
          project: projects,
          student: {
            id: users.id,
            firstName: users.firstName,
            lastName: users.lastName,
            email: users.email,
          },
        })
        .from(projects)
        .leftJoin(users, eq(projects.studentId, users.id))
        .where(inArray(projects.studentId, eligibleIds))
        .orderBy(desc(projects.createdAt));
    }

    return this.db
      .select({
        project: projects,
        student: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          email: users.email,
        },
      })
      .from(projects)
      .leftJoin(users, eq(projects.studentId, users.id))
      .orderBy(desc(projects.createdAt));
  }

  async findProjectById(actor: JwtPayload, id: string) {
    const [project] = await this.db
      .select()
      .from(projects)
      .where(eq(projects.id, id))
      .limit(1);

    if (!project) throw new NotFoundException('Projet introuvable');

    if (actor.role === 'STUDENT' && project.studentId !== actor.sub)
      throw new ForbiddenException('Accès refusé');

    if (actor.role === 'TEACHER' && project.supervisorId !== actor.sub)
      throw new ForbiddenException('Accès refusé');

    const projectMilestones = await this.db
      .select()
      .from(milestones)
      .where(eq(milestones.projectId, id))
      .orderBy(milestones.order);

    return { ...project, milestones: projectMilestones };
  }

  async reviewProject(
    actor: JwtPayload,
    id: string,
    action: 'APPROVE' | 'REJECT',
    reason?: string,
  ) {
    if (!(SUPERVISOR_ROLES as readonly string[]).includes(actor.role)) {
      throw new ForbiddenException('Rôle insuffisant');
    }

    const [project] = await this.db
      .select()
      .from(projects)
      .where(eq(projects.id, id))
      .limit(1);

    if (!project) throw new NotFoundException('Projet introuvable');

    if (actor.role === 'RESPONSIBLE') {
      await this.assertResponsibleScope(
        actor.sub,
        this.getProjectType(project),
      );
    }

    if (project.status !== 'PROPOSITION') {
      throw new BadRequestException('Ce projet ne peut plus être examiné');
    }

    if (action === 'REJECT' && !reason) {
      throw new BadRequestException('Un motif de refus est obligatoire');
    }

    // CORRECTION : en cas de REJECT, le projet reste à PROPOSITION mais
    // le rejectionReason est enregistré pour que l'étudiant puisse le corriger.
    // En cas d'APPROVE, le projet passe à EN_COURS.
    const newStatus = action === 'APPROVE' ? 'EN_COURS' : 'PROPOSITION';

    await this.db
      .update(projects)
      .set({
        status: newStatus,
        rejectionReason: action === 'REJECT' ? reason : null,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, id));

    await this.audit(actor.sub, `PROJECT_${action}D`, 'project', id, {
      reason,
    });
    return { message: `Projet ${action === 'APPROVE' ? 'validé' : 'refusé'}` };
  }

  async assignSupervisor(
    actor: JwtPayload,
    projectId: string,
    dto: AssignSupervisorDto,
  ) {
    if (!(SUPERVISOR_ROLES as readonly string[]).includes(actor.role)) {
      throw new ForbiddenException('Rôle insuffisant');
    }

    const [profile] = await this.db
      .select()
      .from(teacherProfiles)
      .where(eq(teacherProfiles.userId, dto.supervisorId))
      .limit(1);

    if (profile) {
      const [{ value: currentLoad }] = await this.db
        .select({ value: count() })
        .from(projects)
        .where(
          and(
            eq(projects.supervisorId, dto.supervisorId),
            eq(projects.status, 'EN_COURS'),
          ),
        );

      if (Number(currentLoad) >= Number(profile.maxProjects)) {
        throw new BadRequestException(
          `Cet encadrant a atteint son plafond de ${profile.maxProjects} projets`,
        );
      }
    }

    await this.db
      .update(projects)
      .set({ supervisorId: dto.supervisorId, updatedAt: new Date() })
      .where(eq(projects.id, projectId));

    await this.audit(actor.sub, 'SUPERVISOR_ASSIGNED', 'project', projectId, {
      supervisorId: dto.supervisorId,
    });
    return { message: 'Encadrant affecté avec succès' };
  }

  async archiveProject(actor: JwtPayload, id: string) {
    if (!(SUPERVISOR_ROLES as readonly string[]).includes(actor.role)) {
      throw new ForbiddenException('Rôle insuffisant');
    }

    await this.db
      .update(projects)
      .set({ status: 'ARCHIVE', updatedAt: new Date() })
      .where(eq(projects.id, id));

    await this.audit(actor.sub, 'PROJECT_ARCHIVED', 'project', id);
    return { message: 'Projet archivé' };
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // JALONS
  // ═══════════════════════════════════════════════════════════════════════════

  async createMilestone(
    actor: JwtPayload,
    projectId: string,
    dto: CreateMilestoneDto,
  ) {
    if (!(TEACHER_ROLES as readonly string[]).includes(actor.role)) {
      throw new ForbiddenException("Seul l'encadrant peut définir les jalons");
    }

    const [project] = await this.db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);

    if (!project) throw new NotFoundException('Projet introuvable');

    if (actor.role === 'RESPONSIBLE') {
      await this.assertResponsibleScope(
        actor.sub,
        this.getProjectType(project),
      );
    }

    // TEACHER et RESPONSIBLE-encadrant uniquement (supervisorId strict)
    if (project.supervisorId !== actor.sub) {
      throw new ForbiddenException("Vous n'êtes pas l'encadrant de ce projet");
    }

    if (dto.isFinal) {
      await this.db
        .update(milestones)
        .set({ isFinal: false, updatedAt: new Date() })
        .where(
          and(
            eq(milestones.projectId, projectId),
            eq(milestones.isFinal, true),
          ),
        );
    }

    const [milestone] = await this.db
      .insert(milestones)
      .values({
        ...dto,
        projectId,
        dueDate: new Date(dto.dueDate),
        isFinal: dto.isFinal ?? false,
      })
      .returning();

    await this.audit(
      actor.sub,
      'MILESTONE_CREATED',
      'milestone',
      milestone.id,
      { isFinal: milestone.isFinal },
    );
    return milestone;
  }

  async findMilestonesByProject(_actor: JwtPayload, projectId: string) {
    return this.db
      .select()
      .from(milestones)
      .where(eq(milestones.projectId, projectId))
      .orderBy(milestones.order);
  }

  async setMilestoneFinal(
    actor: JwtPayload,
    projectId: string,
    milestoneId: string,
  ) {
    // CORRECTION : TEACHER et RESPONSIBLE-encadrant (cohérent avec controller)
    if (!(TEACHER_ROLES as readonly string[]).includes(actor.role)) {
      throw new ForbiddenException(
        "Seul l'encadrant peut désigner le jalon final",
      );
    }

    const [project] = await this.db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);

    if (!project) throw new NotFoundException('Projet introuvable');

    if (actor.role === 'RESPONSIBLE') {
      await this.assertResponsibleScope(
        actor.sub,
        this.getProjectType(project),
      );
    }

    // Vérification stricte : l'acteur doit être l'encadrant effectif
    if (project.supervisorId !== actor.sub) {
      throw new ForbiddenException("Vous n'êtes pas l'encadrant de ce projet");
    }

    const [milestone] = await this.db
      .select()
      .from(milestones)
      .where(
        and(
          eq(milestones.id, milestoneId),
          eq(milestones.projectId, projectId),
        ),
      )
      .limit(1);

    if (!milestone) throw new NotFoundException('Jalon introuvable');

    // Démarquer l'ancien jalon final
    await this.db
      .update(milestones)
      .set({ isFinal: false, updatedAt: new Date() })
      .where(
        and(eq(milestones.projectId, projectId), eq(milestones.isFinal, true)),
      );

    // Marquer le nouveau
    const [updated] = await this.db
      .update(milestones)
      .set({ isFinal: true, updatedAt: new Date() })
      .where(eq(milestones.id, milestoneId))
      .returning();

    await this.audit(
      actor.sub,
      'MILESTONE_SET_FINAL',
      'milestone',
      milestoneId,
      { projectId },
    );

    return updated;
  }

  async checkAndSubmitProject(
    projectId: string,
    milestoneId: string,
  ): Promise<void> {
    const [milestone] = await this.db
      .select()
      .from(milestones)
      .where(
        and(
          eq(milestones.id, milestoneId),
          eq(milestones.projectId, projectId),
          eq(milestones.isFinal, true),
        ),
      )
      .limit(1);

    if (!milestone) return;

    const [project] = await this.db
      .select()
      .from(projects)
      .where(and(eq(projects.id, projectId), eq(projects.status, 'EN_COURS')))
      .limit(1);

    if (!project) return;

    await this.db
      .update(projects)
      .set({ status: 'SOUMIS', updatedAt: new Date() })
      .where(eq(projects.id, projectId));

    await this.db.insert(auditLogs).values({
      actorId: project.studentId,
      action: 'PROJECT_SUBMITTED',
      entityType: 'project',
      entityId: projectId,
      metadata: JSON.stringify({
        milestoneId,
        triggeredBy: 'deliverable_approved',
      }),
    });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // SUJETS
  // ═══════════════════════════════════════════════════════════════════════════

  async createSubject(actor: JwtPayload, dto: CreateSubjectDto) {
    const allowed = ['TEACHER', 'RESPONSIBLE', 'STUDENT'] as const;
    if (!(allowed as readonly string[]).includes(actor.role)) {
      throw new ForbiddenException('Rôle insuffisant pour proposer un sujet');
    }

    const isStudent = actor.role === 'STUDENT';

    // Étudiant : supervisorId obligatoire
    if (isStudent && !dto.supervisorId) {
      throw new BadRequestException(
        'Vous devez choisir un encadrant pour votre sujet',
      );
    }

    // Vérifier que l'encadrant choisi est bien TEACHER ou RESPONSIBLE
    if (isStudent && dto.supervisorId) {
      const [supervisor] = await this.db
        .select({ id: users.id, role: users.role })
        .from(users)
        .where(eq(users.id, dto.supervisorId))
        .limit(1);

      if (!supervisor) throw new NotFoundException('Encadrant introuvable');

      if (!['TEACHER', 'RESPONSIBLE'].includes(supervisor.role)) {
        throw new BadRequestException(
          "L'encadrant désigné doit être un enseignant",
        );
      }
    }

    // supervisorId = enseignant choisi pour étudiant, actor.sub pour enseignant/responsable
    const supervisorId = isStudent ? (dto.supervisorId as string) : actor.sub;

    const [subject] = await this.db
      .insert(projectSubjects)
      .values({
        title: dto.title,
        description: dto.description,
        type: dto.type,
        supervisorId,
        proposedByStudentId: isStudent ? actor.sub : null,
        validationStatus: 'PENDING_VALIDATION',
        isAvailable: false,
      })
      .returning();

    await this.audit(
      actor.sub,
      isStudent ? 'SUBJECT_PROPOSED_BY_STUDENT' : 'SUBJECT_CREATED',
      'subject',
      subject.id,
    );
    return subject;
  }

  async findAllSubjects(actor: JwtPayload) {
    // 1. Récupérer tous les sujets CLÔTURÉS (visibles pour tous)
    // 2. Ajouter les sujets dont l'utilisateur est l'auteur (même non-clôturés)

    // Jointure complexe pour récupérer les sujets accessibles
    const subjects = await this.db
      .select()
      .from(projectSubjects)
      .orderBy(desc(projectSubjects.createdAt));

    // Filtrer côté application pour garantir la logique métier :
    // - Si CLOSED -> visible pour tous
    // - Si propriétaire -> visible pour tous les statuts
    // - Sinon -> filtrer selon les règles précédentes (si nécessaire)
    return subjects.filter((s) => {
      // 1. Sujets CLÔTURÉS -> visibles pour tous
      if (s.validationStatus === 'CLOSED') return true;

      // 2. Sujets de l'utilisateur (auteur) -> visibles quel que soit le statut
      if (s.proposedByStudentId === actor.sub || s.supervisorId === actor.sub)
        return true;

      // 3. Sujets REFUSÉS -> visibles UNIQUEMENT par l'auteur (déjà couvert par la règle 2)
      // Donc, si on arrive ici, on exclut les sujets REJECTED s'ils ne sont pas les nôtres
      if (s.validationStatus === 'REJECTED') return false;

      // 4. Pour les autres statuts (VALIDATED, etc.), appliquer les règles par rôle
      if (actor.role === 'STUDENT') return s.validationStatus === 'VALIDATED';
      if (actor.role === 'TEACHER') return s.supervisorId === actor.sub;
      if (actor.role === 'RESPONSIBLE') return true; // Raffiner au besoin

      return true;
    });
  }

  async deleteSubject(actor: JwtPayload, subjectId: string) {
    const [subject] = await this.db
      .select()
      .from(projectSubjects)
      .where(eq(projectSubjects.id, subjectId))
      .limit(1);

    if (!subject) throw new NotFoundException('Sujet introuvable');

    const isOwner =
      subject.proposedByStudentId === actor.sub ||
      subject.supervisorId === actor.sub;

    if (!isOwner && actor.role !== 'ADMIN')
      throw new ForbiddenException('Accès refusé');

    if (subject.validationStatus !== 'REJECTED') {
      throw new BadRequestException(
        'Seuls les sujets refusés peuvent être supprimés',
      );
    }

    await this.db
      .delete(projectSubjects)
      .where(eq(projectSubjects.id, subjectId));

    await this.audit(actor.sub, 'SUBJECT_DELETED', 'subject', subjectId);
    return { message: 'Sujet supprimé' };
  }

  async findPendingSubjects(actor: JwtPayload) {
    if (actor.role !== 'RESPONSIBLE') {
      throw new ForbiddenException('Réservé au responsable de département');
    }

    const allowedTypes = await this.getResponsibleAllowedTypes(actor.sub);
    if (allowedTypes.length === 0) return [];

    // CORRECTION : jointure double pour récupérer le proposant
    // Si sujet proposé par étudiant → jointure sur proposedByStudentId
    // Si sujet proposé par teacher → proposedBy sera null (leftJoin) → frontend affiche "Enseignant"
    return this.db
      .select({
        subject: projectSubjects,
        proposedBy: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          email: users.email,
        },
      })
      .from(projectSubjects)
      .leftJoin(users, eq(projectSubjects.proposedByStudentId, users.id))
      .where(
        and(
          eq(projectSubjects.validationStatus, 'PENDING_VALIDATION'),
          inArray(projectSubjects.type, allowedTypes),
        ),
      )
      .orderBy(desc(projectSubjects.createdAt));
  }

  async validateSubject(
    actor: JwtPayload,
    subjectId: string,
    payload: ValidateSubjectPayload,
  ) {
    if (actor.role !== 'RESPONSIBLE') {
      throw new ForbiddenException(
        'Seul le responsable de département peut valider les sujets',
      );
    }

    const [subject] = await this.db
      .select()
      .from(projectSubjects)
      .where(eq(projectSubjects.id, subjectId))
      .limit(1);

    if (!subject) throw new NotFoundException('Sujet introuvable');

    if (subject.validationStatus !== 'PENDING_VALIDATION') {
      throw new BadRequestException('Ce sujet a déjà été traité');
    }

    await this.assertResponsibleScope(actor.sub, subject.type);

    // ── REFUS ────────────────────────────────────────────────────────────────
    if (payload.action === 'REJECT') {
      if (!payload.reason) {
        throw new BadRequestException('Un motif de refus est obligatoire');
      }

      await this.db
        .update(projectSubjects)
        .set({
          validationStatus: 'REJECTED',
          rejectionReason: payload.reason,
          isAvailable: false,
          updatedAt: new Date(),
        })
        .where(eq(projectSubjects.id, subjectId));

      await this.audit(actor.sub, 'SUBJECT_REJECTED', 'subject', subjectId, {
        reason: payload.reason,
      });

      return { message: 'Sujet refusé' };
    }

    // ── VALIDATION ────────────────────────────────────────────────────────────
    // Le RESPONSIBLE peut remplacer l'encadrant via payload.supervisorId,
    // sinon on garde celui défini lors de la proposition.
    const finalSupervisorId = payload.supervisorId ?? subject.supervisorId;

    // Vérifier la charge de l'encadrant final
    const [supervisorProfile] = await this.db
      .select()
      .from(teacherProfiles)
      .where(eq(teacherProfiles.userId, finalSupervisorId))
      .limit(1);

    if (supervisorProfile) {
      const [{ value: currentLoad }] = await this.db
        .select({ value: count() })
        .from(projects)
        .where(
          and(
            eq(projects.supervisorId, finalSupervisorId),
            eq(projects.status, 'EN_COURS'),
          ),
        );

      if (Number(currentLoad) >= Number(supervisorProfile.maxProjects)) {
        throw new BadRequestException(
          `Cet encadrant a atteint son plafond de ${supervisorProfile.maxProjects} projets`,
        );
      }
    }

    // ── CAS : sujet proposé par un étudiant ──────────────────────────────────
    // CORRECTION : on ne passe jamais par VALIDATED pour un sujet étudiant.
    // On va directement à CLOSED + création du projet automatique.
    if (subject.proposedByStudentId) {
      const [newProject] = await this.db
        .insert(projects)
        .values({
          title: subject.title,
          description: subject.description,
          type: subject.type,
          studentId: subject.proposedByStudentId,
          supervisorId: finalSupervisorId,
          status: 'EN_COURS',
          academicYear: this.currentAcademicYear(),
        })
        .returning();

      // Directement CLOSED — jamais disponible à la candidature
      await this.db
        .update(projectSubjects)
        .set({
          validationStatus: 'CLOSED',
          isAvailable: false,
          supervisorId: finalSupervisorId,
          updatedAt: new Date(),
        })
        .where(eq(projectSubjects.id, subjectId));

      await this.audit(
        actor.sub,
        'PROJECT_AUTO_CREATED_FROM_STUDENT_SUBJECT',
        'project',
        newProject.id,
        { subjectId },
      );

      await this.audit(
        actor.sub,
        'SUBJECT_VALIDATED_CLOSED',
        'subject',
        subjectId,
        {
          supervisorId: finalSupervisorId,
        },
      );

      return { message: 'Sujet validé et projet créé automatiquement' };
    }

    // ── CAS : sujet proposé par un enseignant → VALIDATED + disponible ───────
    await this.db
      .update(projectSubjects)
      .set({
        validationStatus: 'VALIDATED',
        isAvailable: true,
        supervisorId: finalSupervisorId,
        updatedAt: new Date(),
      })
      .where(eq(projectSubjects.id, subjectId));

    await this.audit(actor.sub, 'SUBJECT_VALIDATED', 'subject', subjectId, {
      supervisorId: finalSupervisorId,
    });

    return { message: 'Sujet validé et disponible pour candidature' };
  }

  async findSubjectById(id: string) {
    const [subject] = await this.db
      .select()
      .from(projectSubjects)
      .where(eq(projectSubjects.id, id))
      .limit(1);

    if (!subject) throw new NotFoundException('Sujet introuvable');

    const [supervisor] = subject.supervisorId
      ? await this.db
          .select({
            firstName: users.firstName,
            lastName: users.lastName,
            email: users.email,
          })
          .from(users)
          .where(eq(users.id, subject.supervisorId))
          .limit(1)
      : [undefined];

    const applications = await this.db
      .select({
        id: subjectApplications.id,
        subjectId: subjectApplications.subjectId,
        studentId: subjectApplications.studentId,
        message: subjectApplications.message,
        status: subjectApplications.status,
        createdAt: subjectApplications.createdAt,
        student: {
          firstName: users.firstName,
          lastName: users.lastName,
          email: users.email,
        },
      })
      .from(subjectApplications)
      .leftJoin(users, eq(subjectApplications.studentId, users.id))
      .where(eq(subjectApplications.subjectId, id));

    return { ...subject, supervisor: supervisor ?? null, applications };
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // CANDIDATURES
  // ═══════════════════════════════════════════════════════════════════════════

  async applyToSubject(actor: JwtPayload, dto: ApplySubjectDto) {
    if (actor.role !== 'STUDENT') {
      throw new ForbiddenException('Seuls les étudiants peuvent postuler');
    }

    const [subject] = await this.db
      .select()
      .from(projectSubjects)
      .where(eq(projectSubjects.id, dto.subjectId))
      .limit(1);

    if (!subject) throw new NotFoundException('Sujet introuvable');

    if (subject.validationStatus !== 'VALIDATED' || !subject.isAvailable) {
      throw new BadRequestException("Ce sujet n'est pas disponible");
    }

    const [existing] = await this.db
      .select()
      .from(subjectApplications)
      .where(
        and(
          eq(subjectApplications.subjectId, dto.subjectId),
          eq(subjectApplications.studentId, actor.sub),
        ),
      )
      .limit(1);

    if (existing)
      throw new BadRequestException('Vous avez déjà postulé à ce sujet');

    const [application] = await this.db
      .insert(subjectApplications)
      .values({
        subjectId: dto.subjectId,
        studentId: actor.sub,
        message: dto.message,
        status: 'PENDING',
      })
      .returning();

    await this.audit(
      actor.sub,
      'APPLICATION_SUBMITTED',
      'application',
      application.id,
    );
    return application;
  }

  async reviewApplication(
    actor: JwtPayload,
    applicationId: string,
    dto: ReviewApplicationDto,
  ) {
    if (!(TEACHER_ROLES as readonly string[]).includes(actor.role)) {
      throw new ForbiddenException('Rôle insuffisant');
    }

    const [application] = await this.db
      .select()
      .from(subjectApplications)
      .where(eq(subjectApplications.id, applicationId))
      .limit(1);

    if (!application) throw new NotFoundException('Candidature introuvable');

    // TEACHER : vérifier que le sujet lui appartient
    if (actor.role === 'TEACHER') {
      const [subject] = await this.db
        .select()
        .from(projectSubjects)
        .where(
          and(
            eq(projectSubjects.id, application.subjectId),
            eq(projectSubjects.supervisorId, actor.sub),
          ),
        )
        .limit(1);

      if (!subject)
        throw new ForbiddenException('Ce sujet ne vous appartient pas');
    }

    await this.db
      .update(subjectApplications)
      .set({ status: dto.status })
      .where(eq(subjectApplications.id, applicationId));

    // Si candidature acceptée → création du projet + fermeture du sujet
    if (dto.status === 'ACCEPTED') {
      const [subject] = await this.db
        .select()
        .from(projectSubjects)
        .where(eq(projectSubjects.id, application.subjectId))
        .limit(1);

      if (subject) {
        await this.db.insert(projects).values({
          title: subject.title,
          description: subject.description,
          type: subject.type,
          studentId: application.studentId,
          supervisorId: subject.supervisorId,
          status: 'EN_COURS',
          academicYear: this.currentAcademicYear(),
        });

        await this.db
          .update(projectSubjects)
          .set({
            isAvailable: false,
            validationStatus: 'CLOSED',
            updatedAt: new Date(),
          })
          .where(eq(projectSubjects.id, application.subjectId));
      }
    }

    await this.audit(
      actor.sub,
      `APPLICATION_${dto.status}`,
      'application',
      applicationId,
    );
    return {
      message: `Candidature ${dto.status === 'ACCEPTED' ? 'acceptée' : 'refusée'}`,
    };
  }

  async getMyApplications(actor: JwtPayload) {
    if (actor.role !== 'STUDENT')
      throw new ForbiddenException('Accès réservé aux étudiants');

    return this.db
      .select()
      .from(subjectApplications)
      .where(eq(subjectApplications.studentId, actor.sub))
      .orderBy(desc(subjectApplications.createdAt));
  }
}
