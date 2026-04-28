import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import { eq, desc, count, and, inArray } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { DRIZZLE_TOKEN } from '../../database/database.module';
import * as schema from '../../database/schemas/index';
import { projects, milestones } from '../../database/schemas/projects.schema';
import { users } from '../../database/schemas/auth.schema';
import { deliverables } from '../../database/schemas/deliverables.schema';
import { defenses } from '../../database/schemas/jury.schema';
import { meetSessions } from '../../database/schemas/communications.schema';

import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import type { ReportFiltersDto } from './dto/report-filters.dto';

@Injectable()
export class ReportingService {
  constructor(
    @Inject(DRIZZLE_TOKEN)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  // ─── Stats globales (RESPONSIBLE / ADMIN) ────────────────────────────────
  async getGlobalStats(actor: JwtPayload) {
    if (!['RESPONSIBLE', 'ADMIN'].includes(actor.role)) {
      throw new ForbiddenException('Accès refusé');
    }

    const [totalProjects] = await this.db.select({ v: count() }).from(projects);
    const [totalStudents] = await this.db
      .select({ v: count() })
      .from(users)
      .where(eq(users.role, 'STUDENT'));
    const [totalTeachers] = await this.db
      .select({ v: count() })
      .from(users)
      .where(eq(users.role, 'TEACHER'));
    const [totalDeliveries] = await this.db
      .select({ v: count() })
      .from(deliverables);
    const [totalSessions] = await this.db
      .select({ v: count() })
      .from(meetSessions);
    const [totalDefenses] = await this.db.select({ v: count() }).from(defenses);

    // Répartition par statut
    const statusCounts = await Promise.all(
      ['PROPOSITION', 'EN_COURS', 'SOUMIS', 'SOUTENU', 'ARCHIVE'].map(
        async (status) => {
          const [{ v }] = await this.db
            .select({ v: count() })
            .from(projects)
            .where(
              eq(
                projects.status,
                status as
                  | 'PROPOSITION'
                  | 'EN_COURS'
                  | 'SOUMIS'
                  | 'SOUTENU'
                  | 'ARCHIVE',
              ),
            );
          return { status, count: Number(v) };
        },
      ),
    );

    // Répartition par type
    const typeCounts = await Promise.all(
      ['PFE', 'MEMOIRE', 'THESE'].map(async (type) => {
        const [{ v }] = await this.db
          .select({ v: count() })
          .from(projects)
          .where(eq(projects.type, type as 'PFE' | 'MEMOIRE' | 'THESE'));
        return { type, count: Number(v) };
      }),
    );

    // Livrables par statut
    const deliverableStats = await Promise.all(
      ['PENDING', 'APPROVED', 'REVISION_REQUESTED'].map(async (status) => {
        const [{ v }] = await this.db
          .select({ v: count() })
          .from(deliverables)
          .where(
            eq(
              deliverables.status,
              status as 'PENDING' | 'APPROVED' | 'REVISION_REQUESTED',
            ),
          );
        return { status, count: Number(v) };
      }),
    );

    const totalD = Number(totalDeliveries.v);
    const approvedD =
      deliverableStats.find((d) => d.status === 'APPROVED')?.count ?? 0;
    const validationRate =
      totalD > 0 ? Math.round((approvedD / totalD) * 100) : 0;

    return {
      overview: {
        totalProjects: Number(totalProjects.v),
        totalStudents: Number(totalStudents.v),
        totalTeachers: Number(totalTeachers.v),
        totalDeliveries: totalD,
        totalSessions: Number(totalSessions.v),
        totalDefenses: Number(totalDefenses.v),
        validationRate,
      },
      byStatus: statusCounts,
      byType: typeCounts,
      deliverables: deliverableStats,
    };
  }

  // ─── Stats encadrant (TEACHER / RESPONSIBLE) ─────────────────────────────
  async getTeacherStats(actor: JwtPayload) {
    if (!['TEACHER', 'RESPONSIBLE'].includes(actor.role)) {
      throw new ForbiddenException('Accès refusé');
    }

    const myProjects = await this.db
      .select()
      .from(projects)
      .where(eq(projects.supervisorId, actor.sub))
      .orderBy(desc(projects.updatedAt));

    // CORRECTION BUG 1 : compter uniquement les livrables PENDING
    // sur LES PROJETS de cet encadrant — pas tous les livrables du système
    const myProjectIds = myProjects.map((p) => p.id);
    let pendingCount = 0;

    if (myProjectIds.length > 0) {
      const [{ v }] = await this.db
        .select({ v: count() })
        .from(deliverables)
        .where(
          and(
            eq(deliverables.status, 'PENDING'),
            inArray(deliverables.projectId, myProjectIds),
          ),
        );
      pendingCount = Number(v);
    }

    const [{ v: sessionsCount }] = await this.db
      .select({ v: count() })
      .from(meetSessions)
      .where(eq(meetSessions.supervisorId, actor.sub));

    return {
      totalProjects: myProjects.length,
      projectsByStatus: {
        EN_COURS: myProjects.filter((p) => p.status === 'EN_COURS').length,
        SOUMIS: myProjects.filter((p) => p.status === 'SOUMIS').length,
        SOUTENU: myProjects.filter((p) => p.status === 'SOUTENU').length,
      },
      pendingDeliverables: pendingCount,
      totalSessions: Number(sessionsCount),
      recentProjects: myProjects.slice(0, 5),
    };
  }

  // ─── Stats étudiant ──────────────────────────────────────────────────────
  async getStudentStats(actor: JwtPayload) {
    if (actor.role !== 'STUDENT') {
      throw new ForbiddenException('Accès refusé');
    }

    const myProjects = await this.db
      .select()
      .from(projects)
      .where(eq(projects.studentId, actor.sub));

    const myDeliverables = await this.db
      .select()
      .from(deliverables)
      .where(eq(deliverables.studentId, actor.sub))
      .orderBy(desc(deliverables.createdAt));

    const mySessions = await this.db
      .select()
      .from(meetSessions)
      .where(eq(meetSessions.studentId, actor.sub))
      .orderBy(desc(meetSessions.scheduledAt));

    const activeProject = myProjects.find(
      (p) => p.status === 'EN_COURS' || p.status === 'SOUMIS',
    );

    let milestoneProgress = { total: 0, completed: 0, overdue: 0 };

    if (activeProject) {
      const projectMilestones = await this.db
        .select()
        .from(milestones)
        .where(eq(milestones.projectId, activeProject.id));

      milestoneProgress = {
        total: projectMilestones.length,
        completed: projectMilestones.filter((m) => m.status === 'COMPLETED')
          .length,
        overdue: projectMilestones.filter((m) => m.status === 'OVERDUE').length,
      };
    }

    return {
      activeProject,
      totalProjects: myProjects.length,
      totalDeliverables: myDeliverables.length,
      deliverablesByStatus: {
        PENDING: myDeliverables.filter((d) => d.status === 'PENDING').length,
        APPROVED: myDeliverables.filter((d) => d.status === 'APPROVED').length,
        REVISION_REQUESTED: myDeliverables.filter(
          (d) => d.status === 'REVISION_REQUESTED',
        ).length,
      },
      milestoneProgress,
      upcomingSessions: mySessions
        .filter((s) => new Date(s.scheduledAt) > new Date())
        .slice(0, 3),
      recentDeliverables: myDeliverables.slice(0, 5),
    };
  }

  // ─── Export projets (pour CSV/Excel côté frontend) ───────────────────────
  async exportProjects(actor: JwtPayload, filters: ReportFiltersDto) {
    if (!['RESPONSIBLE', 'ADMIN'].includes(actor.role)) {
      throw new ForbiddenException('Accès réservé au responsable');
    }

    // Jointure avec student ET supervisor pour avoir les deux noms dans l'export
    const studentAlias = users;
    const rows = await this.db
      .select({
        id: projects.id,
        title: projects.title,
        type: projects.type,
        status: projects.status,
        academicYear: projects.academicYear,
        createdAt: projects.createdAt,
        studentFirstName: studentAlias.firstName,
        studentLastName: studentAlias.lastName,
        studentEmail: studentAlias.email,
      })
      .from(projects)
      .leftJoin(studentAlias, eq(projects.studentId, studentAlias.id))
      .orderBy(desc(projects.createdAt));

    // Filtrage JS (flexible, évite le SQL dynamique complexe)
    return rows.filter((r) => {
      const matchYear =
        !filters.academicYear || r.academicYear === filters.academicYear;
      const matchType = !filters.type || r.type === filters.type;
      const matchStatus = !filters.status || r.status === filters.status;
      return matchYear && matchType && matchStatus;
    });
  }
}
