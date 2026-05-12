import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DRIZZLE_TOKEN } from '../../database/database.module';
import * as schema from '../../database/schemas/index';
import { defenses, juryMembers } from '../../database/schemas/jury.schema';
import { projects } from '../../database/schemas/projects.schema';
import { users } from '../../database/schemas/auth.schema';

@Injectable()
export class PVGeneratorService {
  constructor(
    @Inject(DRIZZLE_TOKEN)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async getPVData(defenseId: string) {
    const defense = await this.db.query.defenses.findFirst({
      where: eq(defenses.id, defenseId),
      with: {
        project: {
          with: {
            student: {
              with: {
                profile: true,
              },
            },
            supervisor: true,
          },
        },
        juryMembers: {
          with: {
            teacher: true,
          },
        },
      },
    });

    if (!defense) {
      throw new NotFoundException('Soutenance non trouvée');
    }

    const { project, juryMembers: jury } = defense;
    const matricule = project.student.profile?.matricule || 'Non défini';

    return {
      institution: {
        name: 'Université SUSTPA',
        department: 'Département Informatique',
      },
      student: {
        fullName: `${project.student.firstName} ${project.student.lastName}`,
        matricule,
        specialization: 'Génie Logiciel',
      },
      project: {
        title: project.title,
        supervisor: project.supervisor ? `${project.supervisor.firstName} ${project.supervisor.lastName}` : 'Non défini',
      },
      defense: {
        date: defense.scheduledAt,
        room: defense.room,
        grade: defense.finalGrade,
        mention: this.calculateMention(defense.finalGrade),
      },
      jury: {
        president: jury.find((m) => m.juryRole === 'PRESIDENT')?.teacher ? `${jury.find((m) => m.juryRole === 'PRESIDENT')?.teacher.firstName} ${jury.find((m) => m.juryRole === 'PRESIDENT')?.teacher.lastName}` : 'Non défini',
        rapporteurs: jury.filter((m) => m.juryRole === 'RAPPORTEUR').map(m => `${m.teacher.firstName} ${m.teacher.lastName}`),
        examinateurs: jury.filter((m) => m.juryRole === 'EXAMINATEUR').map(m => `${m.teacher.firstName} ${m.teacher.lastName}`),
        encadrant: project.supervisor ? `${project.supervisor.firstName} ${project.supervisor.lastName}` : 'Non défini',
      },
    };
  }

  private calculateMention(grade: number | null): string {
    if (grade === null) return 'N/A';
    if (grade >= 16) return 'Très Bien';
    if (grade >= 14) return 'Bien';
    if (grade >= 12) return 'Assez Bien';
    if (grade >= 10) return 'Passable';
    return 'Ajourné';
  }
}
