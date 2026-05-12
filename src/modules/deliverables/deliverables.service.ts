import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailerService } from '@nestjs-modules/mailer';
import { eq, and, desc, max, inArray } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { Response as ExpressResponse } from 'express';

import { DRIZZLE_TOKEN } from '../../database/database.module';
import * as schema from '../../database/schemas/index';
import {
  deliverables,
  deliverableReviews,
  auditLogs,
} from '../../database/schemas/deliverables.schema';
import { projects } from '../../database/schemas/projects.schema';
import { users } from '../../database/schemas/auth.schema';
import { CloudinaryService } from './cloudinary.service';
import { ProjectsService } from '../projects/projects.service';

import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import type { UploadDeliverableDto } from './dto/upload-deliverable.dto';
import type { ReviewDeliverableDto } from './dto/review-deliverable.dto';
import type { AddCommentDto } from './dto/add-comment.dto';

const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/zip',
  'application/x-zip-compressed',
];
const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;

// RESPONSIBLE inclus — il peut être encadrant d'un projet
const REVIEWER_ROLES = ['TEACHER', 'RESPONSIBLE'] as const;
// RESPONSIBLE inclus — un chef de département peut annoter
const COMMENTER_ROLES = ['TEACHER', 'JURY_MEMBER', 'RESPONSIBLE'] as const;
const AUDIT_ROLES = ['TEACHER', 'RESPONSIBLE', 'ADMIN'] as const;

@Injectable()
export class DeliverablesService {
  constructor(
    @Inject(DRIZZLE_TOKEN)
    private readonly db: NodePgDatabase<typeof schema>,
    private readonly cloudinary: CloudinaryService,
    private readonly config: ConfigService,
    private readonly mailer: MailerService,
    private readonly projectsService: ProjectsService,
  ) {}

  // ─── Helpers privés ──────────────────────────────────────────

  private async audit(
    actorId: string,
    action: string,
    entityId: string,
    metadata?: Record<string, unknown>,
  ) {
    await this.db.insert(auditLogs).values({
      actorId,
      action,
      entityType: 'deliverable',
      entityId,
      metadata: metadata ? JSON.stringify(metadata) : null,
    });
  }

  // Retourne le projet si l'acteur en est bien l'encadrant, null sinon
  private async getProjectAsSupervisor(projectId: string, actorId: string) {
    const [project] = await this.db
      .select()
      .from(projects)
      .where(
        and(eq(projects.id, projectId), eq(projects.supervisorId, actorId)),
      )
      .limit(1);
    return project ?? null;
  }

  // ─── Upload ──────────────────────────────────────────────────

  async uploadDeliverable(
    actor: JwtPayload,
    dto: UploadDeliverableDto,
    file: Express.Multer.File,
  ) {
    if (actor.role !== 'STUDENT') {
      throw new ForbiddenException(
        'Seuls les étudiants peuvent déposer des livrables',
      );
    }
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException(
        'Format non autorisé. Formats acceptés : PDF, Word, ZIP',
      );
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException('Fichier trop volumineux (max 25 Mo)');
    }

    // Vérifier que le projet appartient bien à cet étudiant
    const [project] = await this.db
      .select()
      .from(projects)
      .where(
        and(eq(projects.id, dto.projectId), eq(projects.studentId, actor.sub)),
      )
      .limit(1);

    if (!project)
      throw new NotFoundException('Projet introuvable ou accès refusé');

    // Versioning automatique par jalon (incrémentation correcte)
    const [maxVersionRow] = await this.db
      .select({ v: max(deliverables.version) })
      .from(deliverables)
      .where(
        and(
          eq(deliverables.projectId, dto.projectId),
          eq(deliverables.milestoneId, dto.milestoneId),
        ),
      );

    const nextVersion = Number(maxVersionRow?.v ?? 0) + 1;
    const folder = `sustpa/projects/${dto.projectId}/deliverables`;
    const baseName = file.originalname.replace(/\s+/g, '_');
    const filename = `v${nextVersion}_${Date.now()}_${baseName}`;

    const uploaded = await this.cloudinary.uploadBuffer(
      file.buffer,
      filename,
      folder,
    );

    const [deliverable] = await this.db
      .insert(deliverables)
      .values({
        milestoneId: dto.milestoneId,
        projectId: dto.projectId,
        studentId: actor.sub,
        title: dto.title,
        version: nextVersion,
        fileUrl: uploaded.secure_url,
        filePublicId: uploaded.public_id,
        fileSize: file.size,
        mimeType: file.mimetype,
        status: 'PENDING',
      })
      .returning();

    await this.audit(actor.sub, 'DELIVERABLE_UPLOADED', deliverable.id, {
      version: nextVersion,
      title: dto.title,
    });

    // Notification email à l'encadrant
    if (project.supervisorId) {
      const [supervisor] = await this.db
        .select()
        .from(users)
        .where(eq(users.id, project.supervisorId))
        .limit(1);

      if (supervisor) {
        await this.mailer.sendMail({
          to: supervisor.email,
          subject: `SUSTPA — Nouveau livrable : ${dto.title}`,
          html: `
            <p>Bonjour ${supervisor.firstName},</p>
            <p>Un nouveau livrable a été déposé sur le projet <strong>${project.title}</strong>.</p>
            <p><strong>Livrable :</strong> ${dto.title} (v${nextVersion})</p>
            <a href="${this.config.get<string>('FRONTEND_URL')}/deliverables/${deliverable.id}">
              Voir le livrable
            </a>
          `,
        });
      }
    }

    return deliverable;
  }

  // Vérifie si un RESPONSIBLE est autorisé à accéder au projet
  private async checkResponsibleAccess(
    actorId: string,
    projectId: string,
  ): Promise<boolean> {
    const [project] = await this.db
      .select({ type: projects.type })
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);
    if (!project) return false;

    const [profile] = await this.db
      .select({ responsibleLevel: schema.teacherProfiles.responsibleLevel })
      .from(schema.teacherProfiles)
      .where(eq(schema.teacherProfiles.userId, actorId))
      .limit(1);

    if (!profile?.responsibleLevel) return false;

    // Utilisation des mappings définis dans ProjectService (via l'injection)
    // Alternative : définir les mappings ici ou exporter depuis ProjectService
    // Pour l'instant on utilise une logique simplifiée cohérente avec les types
    const PROJECT_TYPE_TO_RESPONSIBLE: Record<string, string> = {
      PFE: 'LICENCE',
      MEMOIRE: 'MASTER',
      THESE: 'DOCTORAL',
    };

    return (
      profile.responsibleLevel === PROJECT_TYPE_TO_RESPONSIBLE[project.type]
    );
  }

  // ─── Lister ──────────────────────────────────────────────────

  async findAllDeliverables(actor: JwtPayload) {
    if (actor.role === 'STUDENT') {
      return this.db
        .select()
        .from(deliverables)
        .where(eq(deliverables.studentId, actor.sub))
        .orderBy(desc(deliverables.createdAt));
    }

    if (actor.role === 'TEACHER') {
      const supervisedProjects = await this.db
        .select({ id: projects.id })
        .from(projects)
        .where(eq(projects.supervisorId, actor.sub));

      if (supervisedProjects.length === 0) return [];
      const projectIds = supervisedProjects.map((p) => p.id);

      return this.db
        .select()
        .from(deliverables)
        .where(inArray(deliverables.projectId, projectIds))
        .orderBy(desc(deliverables.createdAt));
    }

    if (actor.role === 'RESPONSIBLE') {
      const [profile] = await this.db
        .select({ responsibleLevel: schema.teacherProfiles.responsibleLevel })
        .from(schema.teacherProfiles)
        .where(eq(schema.teacherProfiles.userId, actor.sub))
        .limit(1);

      if (!profile?.responsibleLevel) return [];

      const LEVEL_MAP: Record<string, string[]> = {
        LICENCE: ['PFE'],
        MASTER: ['MEMOIRE'],
        DOCTORAL: ['THESE'],
      };
      // Cast to the expected literal type
      const allowedTypes = (LEVEL_MAP[profile.responsibleLevel] || []) as (
        | 'PFE'
        | 'MEMOIRE'
        | 'THESE'
      )[];

      // Récupérer les projets autorisés
      const allowedProjects = await this.db
        .select({ id: projects.id })
        .from(projects)
        .where(inArray(projects.type, allowedTypes));

      const projectIds = allowedProjects.map((p) => p.id);
      if (projectIds.length === 0) return [];

      return this.db
        .select()
        .from(deliverables)
        .where(inArray(deliverables.projectId, projectIds))
        .orderBy(desc(deliverables.createdAt));
    }

    // ADMIN : vue globale
    return this.db
      .select()
      .from(deliverables)
      .orderBy(desc(deliverables.createdAt));
  }

  // ─── Détail ──────────────────────────────────────────────────

  async findDeliverableById(actor: JwtPayload, id: string) {
    const [deliverable] = await this.db
      .select()
      .from(deliverables)
      .where(eq(deliverables.id, id))
      .limit(1);

    if (!deliverable) throw new NotFoundException('Livrable introuvable');

    // Contrôle d'accès par rôle
    if (actor.role === 'STUDENT' && deliverable.studentId !== actor.sub) {
      throw new ForbiddenException('Accès refusé');
    }

    if (actor.role === 'TEACHER') {
      const project = await this.getProjectAsSupervisor(
        deliverable.projectId,
        actor.sub,
      );
      if (!project) throw new ForbiddenException('Accès refusé');
    }

    if (actor.role === 'RESPONSIBLE') {
      const isAuthorized = await this.checkResponsibleAccess(
        actor.sub,
        deliverable.projectId,
      );
      if (!isAuthorized)
        throw new ForbiddenException(
          'Accès refusé : projet hors de votre domaine',
        );
    }

    const versions = await this.db
      .select()
      .from(deliverables)
      .where(
        and(
          eq(deliverables.projectId, deliverable.projectId),
          eq(deliverables.milestoneId, deliverable.milestoneId),
        ),
      )
      .orderBy(desc(deliverables.version));

    const reviews = await this.db
      .select()
      .from(deliverableReviews)
      .where(eq(deliverableReviews.deliverableId, id))
      .orderBy(desc(deliverableReviews.createdAt));

    return {
      ...deliverable,
      signedUrl: `/api/v1/deliverables/${id}/stream`,
      versions,
      reviews,
    };
  }

  // ─── Versions par jalon ───────────────────────────────────────

  async findVersionsByMilestone(
    actor: JwtPayload,
    projectId: string,
    milestoneId: string,
  ) {
    return this.db
      .select()
      .from(deliverables)
      .where(
        and(
          eq(deliverables.projectId, projectId),
          eq(deliverables.milestoneId, milestoneId),
        ),
      )
      .orderBy(desc(deliverables.version));
  }

  // ─── Review (approve / révision) ─────────────────────────────

  async reviewDeliverable(
    actor: JwtPayload,
    id: string,
    dto: ReviewDeliverableDto,
  ) {
    if (!(REVIEWER_ROLES as readonly string[]).includes(actor.role)) {
      throw new ForbiddenException(
        "Seul l'encadrant peut valider ou réviser un livrable",
      );
    }

    const [deliverable] = await this.db
      .select()
      .from(deliverables)
      .where(eq(deliverables.id, id))
      .limit(1);

    if (!deliverable) throw new NotFoundException('Livrable introuvable');

    if (deliverable.status === 'APPROVED') {
      throw new BadRequestException('Ce livrable est déjà approuvé');
    }

    // Vérification stricte : l'acteur doit être l'encadrant effectif du projet
    // Couvre TEACHER et RESPONSIBLE-encadrant via project.supervisorId
    const project = await this.getProjectAsSupervisor(
      deliverable.projectId,
      actor.sub,
    );

    if (!project) {
      throw new ForbiddenException("Vous n'êtes pas l'encadrant de ce projet");
    }

    // Enregistrement de la décision (status non null = décision de validation)
    await this.db.insert(deliverableReviews).values({
      deliverableId: id,
      reviewerId: actor.sub,
      status: dto.status,
      comment: dto.comment,
    });

    await this.db
      .update(deliverables)
      .set({ status: dto.status, updatedAt: new Date() })
      .where(eq(deliverables.id, id));

    // Notification email à l'étudiant
    const [student] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, deliverable.studentId))
      .limit(1);

    if (student) {
      const isApproved = dto.status === 'APPROVED';
      await this.mailer.sendMail({
        to: student.email,
        subject: `SUSTPA — Livrable ${isApproved ? 'approuvé ✅' : 'à réviser 🔄'}`,
        html: `
          <p>Bonjour ${student.firstName},</p>
          <p>Votre livrable <strong>${deliverable.title}</strong> (v${deliverable.version})
             a été <strong>${isApproved ? 'approuvé' : 'retourné pour révision'}</strong>.</p>
          ${dto.comment ? `<p><strong>Commentaire :</strong> ${dto.comment}</p>` : ''}
          <a href="${this.config.get<string>('FRONTEND_URL')}/deliverables/${id}">Voir le livrable</a>
        `,
      });
    }

    await this.audit(actor.sub, `DELIVERABLE_${dto.status}`, id, {
      comment: dto.comment,
    });

    // Déclenchement automatique du passage en SOUMIS si jalon final approuvé
    if (dto.status === 'APPROVED') {
      await this.projectsService.checkAndSubmitProject(
        deliverable.projectId,
        deliverable.milestoneId,
      );
    }

    return {
      message:
        dto.status === 'APPROVED' ? 'Livrable approuvé' : 'Révision demandée',
    };
  }

  // ─── Commentaire libre ────────────────────────────────────────

  async addComment(actor: JwtPayload, id: string, dto: AddCommentDto) {
    if (!(COMMENTER_ROLES as readonly string[]).includes(actor.role)) {
      throw new ForbiddenException(
        'Seul un encadrant ou membre du jury peut annoter un livrable',
      );
    }

    const [deliverable] = await this.db
      .select()
      .from(deliverables)
      .where(eq(deliverables.id, id))
      .limit(1);

    if (!deliverable) throw new NotFoundException('Livrable introuvable');

    // CORRECTION : status = null pour les commentaires libres
    // Cela distingue clairement une décision de validation (APPROVED/REVISION_REQUESTED)
    // d'une simple annotation — la table n'est plus polluée avec de faux statuts
    const [review] = await this.db
      .insert(deliverableReviews)
      .values({
        deliverableId: id,
        reviewerId: actor.sub,
        status: null,
        comment: dto.comment,
      })
      .returning();

    await this.audit(actor.sub, 'COMMENT_ADDED', id, { comment: dto.comment });
    return review;
  }

  // ─── Audit ───────────────────────────────────────────────────

  async getAuditLog(actor: JwtPayload, deliverableId: string) {
    if (!(AUDIT_ROLES as readonly string[]).includes(actor.role)) {
      throw new ForbiddenException('Accès refusé');
    }

    return this.db
      .select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.entityType, 'deliverable'),
          eq(auditLogs.entityId, deliverableId),
        ),
      )
      .orderBy(desc(auditLogs.createdAt));
  }

  // ─── Stream fichier ───────────────────────────────────────────

  async streamFile(
    actor: JwtPayload,
    id: string,
    res: ExpressResponse,
  ): Promise<void> {
    const [deliverable] = await this.db
      .select()
      .from(deliverables)
      .where(eq(deliverables.id, id))
      .limit(1);

    if (!deliverable) throw new NotFoundException('Livrable introuvable');

    // STUDENT : seulement ses propres livrables
    if (actor.role === 'STUDENT' && deliverable.studentId !== actor.sub) {
      throw new ForbiddenException('Accès refusé');
    }

    // TEACHER : seulement ses projets supervisés
    if (actor.role === 'TEACHER') {
      const project = await this.getProjectAsSupervisor(
        deliverable.projectId,
        actor.sub,
      );
      if (!project) throw new ForbiddenException('Accès refusé');
    }

    // CORRECTION : RESPONSIBLE vérifié selon le périmètre du projet
    if (actor.role === 'RESPONSIBLE') {
      const isAuthorized = await this.checkResponsibleAccess(
        actor.sub,
        deliverable.projectId,
      );
      if (!isAuthorized)
        throw new ForbiddenException(
          'Accès refusé : projet hors de votre domaine',
        );
    }

    // JURY_MEMBER : accès libre en lecture (consultation dossier soutenance)
    // ADMIN : accès libre

    const { buffer, contentType } = await this.cloudinary.fetchFileBuffer(
      deliverable.filePublicId,
      deliverable.fileUrl,
    );

    res.set({
      'Content-Type': contentType || deliverable.mimeType,
      'Content-Disposition': `inline; filename="${encodeURIComponent(deliverable.title)}.pdf"`,
      'Content-Length': String(buffer.length),
      'Cache-Control': 'private, max-age=3600',
    });

    res.end(buffer);
  }
}
