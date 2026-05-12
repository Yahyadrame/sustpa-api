import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  StreamableFile,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { eq } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { v2 as cloudinary } from 'cloudinary';
import type { TDocumentDefinitions } from 'pdfmake/interfaces';
import { Readable } from 'stream';
import * as https from 'https';
import * as http from 'http';

import { DRIZZLE_TOKEN } from '../../database/database.module';
import * as schema from '../../database/schemas/index';
import { defenses, juryMembers } from '../../database/schemas/jury.schema';
import { projects } from '../../database/schemas/projects.schema';
import { users } from '../../database/schemas/auth.schema';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';

const PdfPrinter = require('pdfmake/js/Printer').default;
const virtualFs = require('pdfmake/js/virtual-fs').default;
const URLResolver = require('pdfmake/js/URLResolver').default;

@Injectable()
export class DefenseMinutesService {
  private readonly logger = new Logger(DefenseMinutesService.name);

  constructor(
    @Inject(DRIZZLE_TOKEN)
    private readonly db: NodePgDatabase<typeof schema>,
    private readonly config: ConfigService,
  ) {
    cloudinary.config({
      cloud_name: this.config.get('CLOUDINARY_CLOUD_NAME'),
      api_key: this.config.get('CLOUDINARY_API_KEY'),
      api_secret: this.config.get('CLOUDINARY_API_SECRET'),
    });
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

    const PROJECT_TYPE_TO_RESPONSIBLE: Record<string, string> = {
      PFE: 'LICENCE',
      MEMOIRE: 'MASTER',
      THESE: 'DOCTORAL',
    };

    return (
      profile.responsibleLevel === PROJECT_TYPE_TO_RESPONSIBLE[project.type]
    );
  }

  async generateMinutes(actor: JwtPayload, defenseId: string): Promise<void> {
    const [defense] = await this.db
      .select()
      .from(defenses)
      .where(eq(defenses.id, defenseId))
      .limit(1);
    if (!defense) throw new NotFoundException('Soutenance introuvable');

    const juryMembersList = await this.db
      .select()
      .from(juryMembers)
      .where(eq(juryMembers.defenseId, defenseId));

    const isPresident = juryMembersList.some(
      (j) => j.teacherId === actor.sub && j.juryRole === 'PRESIDENT',
    );

    const isAuthorizedRole = ['RESPONSIBLE', 'ADMIN'].includes(actor.role);

    if (!isAuthorizedRole && !isPresident) {
      throw new ForbiddenException(
        "Vous n'êtes pas autorisé à générer le procès-verbal",
      );
    }

    if (actor.role === 'RESPONSIBLE') {
      const isAuthorized = await this.checkResponsibleAccess(
        actor.sub,
        defense.projectId,
      );
      if (!isAuthorized)
        throw new ForbiddenException(
          'Accès refusé : soutenance hors de votre domaine',
        );
    }

    if (defense.finalGrade === null) {
      throw new BadRequestException(
        'La note finale doit être saisie avant de générer le procès-verbal',
      );
    }

    const [project] = await this.db
      .select({
        id: projects.id,
        title: projects.title,
        type: projects.type,
        academicYear: projects.academicYear,
        studentId: projects.studentId,
      })
      .from(projects)
      .where(eq(projects.id, defense.projectId))
      .limit(1);

    if (!project) throw new NotFoundException('Projet introuvable');

    const [student] = await this.db
      .select({ firstName: users.firstName, lastName: users.lastName })
      .from(users)
      .where(eq(users.id, project.studentId))
      .limit(1);

    const juryList = await this.db
      .select({
        juryRole: juryMembers.juryRole,
        grade: juryMembers.grade,
        comment: juryMembers.comment,
        firstName: users.firstName,
        lastName: users.lastName,
      })
      .from(juryMembers)
      .leftJoin(users, eq(juryMembers.teacherId, users.id))
      .where(eq(juryMembers.defenseId, defenseId));

    const mentionLabel = (() => {
      const g = defense.finalGrade ?? 0;
      if (g >= 16) return 'Très Bien';
      if (g >= 14) return 'Bien';
      if (g >= 12) return 'Assez Bien';
      if (g >= 10) return 'Passable';
      return 'Insuffisant';
    })();

    const docDefinition: TDocumentDefinitions = {
      pageSize: 'A4',
      pageMargins: [40, 60, 40, 60],
      content: [
        { text: 'UNIVERSITÉ SUSTPA', style: 'header', alignment: 'center' },
        { text: 'DÉPARTEMENT D\'INFORMATIQUE', style: 'subheader', alignment: 'center' },
        { text: '\n\nPROCÈS-VERBAL DE SOUTENANCE DE FIN DE CYCLE', style: 'title' },
        {
          table: {
            widths: ['*', '*'],
            body: [
              [
                { text: 'Informations Candidat', style: 'section', colSpan: 2 },
                {}
              ],
              ['Matricule', project.studentId],
              ['Étudiant', `${student?.firstName ?? ''} ${student?.lastName ?? ''}`],
              ['Projet', project.title],
              ['Année Académique', project.academicYear],
            ]
          },
          layout: 'lightHorizontalLines',
          margin: [0, 20, 0, 20]
        },
        { text: 'Composition du Jury', style: 'section' },
        {
          ul: juryList.map(
            (j) => `${j.juryRole}: ${j.firstName} ${j.lastName}`
          ),
          margin: [0, 5, 0, 15]
        },
        { text: 'Délibération', style: 'section' },
        {
          text: `Après délibération, le jury attribue la note de ${defense.finalGrade}/20, soit la mention "${mentionLabel}".`,
          margin: [0, 5, 0, 20]
        },
        { text: 'Signatures', style: 'section' },
        {
          table: {
            widths: ['*', '*'],
            body: [
              ['Président du Jury', 'Encadrant'],
              ['\n\n\n', '\n\n\n']
            ]
          },
          layout: 'noBorders',
          margin: [0, 30]
        }
      ],
      styles: {
        header: { fontSize: 18, bold: true },
        subheader: { fontSize: 14, margin: [0, 5] },
        title: { fontSize: 20, bold: true, alignment: 'center', margin: [0, 20, 0, 20] },
        section: { fontSize: 12, bold: true, margin: [0, 10, 0, 5] }
      },
    };

    const fonts = {
      Roboto: {
        normal: 'node_modules/pdfmake/fonts/Roboto/Roboto-Regular.ttf',
        bold: 'node_modules/pdfmake/fonts/Roboto/Roboto-Medium.ttf',
        italics: 'node_modules/pdfmake/fonts/Roboto/Roboto-Italic.ttf',
        bolditalics: 'node_modules/pdfmake/fonts/Roboto/Roboto-MediumItalic.ttf',
      },
    };

    const printer = new PdfPrinter(fonts, virtualFs, new URLResolver(virtualFs), undefined);
    const pdfDoc = await printer.createPdfKitDocument(docDefinition);

    const chunks: Buffer[] = [];
    await new Promise<void>((resolve, reject) => {
      pdfDoc.on('data', (chunk: Buffer) => chunks.push(chunk));
      pdfDoc.on('end', resolve);
      pdfDoc.on('error', reject);
      pdfDoc.end();
    });

    const pdfBuffer = Buffer.concat(chunks);

    const uploadResult = await new Promise<{ secure_url: string }>(
      (resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            resource_type: 'raw',
            public_id: `sustpa/pv/${defenseId}`,
            overwrite: true,
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result as { secure_url: string });
          },
        );
        uploadStream.end(pdfBuffer);
      },
    );

    await this.db
      .update(defenses)
      .set({ minutesUrl: uploadResult.secure_url, updatedAt: new Date() })
      .where(eq(defenses.id, defenseId));
  }

  async streamMinutes(
    actor: JwtPayload,
    defenseId: string,
  ): Promise<StreamableFile> {
    if (
      !['RESPONSIBLE', 'ADMIN', 'TEACHER', 'JURY_MEMBER'].includes(actor.role)
    ) {
      throw new ForbiddenException('Accès refusé');
    }

    const [defense] = await this.db
      .select({
        minutesUrl: defenses.minutesUrl,
        projectId: defenses.projectId,
      })
      .from(defenses)
      .where(eq(defenses.id, defenseId))
      .limit(1);

    if (!defense?.minutesUrl) throw new NotFoundException('PV introuvable');

    if (actor.role === 'RESPONSIBLE') {
      const isAuthorized = await this.checkResponsibleAccess(
        actor.sub,
        defense.projectId,
      );
      if (!isAuthorized)
        throw new ForbiddenException('Accès refusé : PV hors de votre domaine');
    }

    const fileBuffer = await new Promise<Buffer>((resolve, reject) => {
      const protocol = defense.minutesUrl!.startsWith('https') ? https : http;
      protocol.get(defense.minutesUrl!, (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => chunks.push(c));
        res.on('end', () => resolve(Buffer.concat(chunks)));
        res.on('error', reject);
      });
    });

    return new StreamableFile(Readable.from(fileBuffer), {
      type: 'application/pdf',
    });
  }
}
