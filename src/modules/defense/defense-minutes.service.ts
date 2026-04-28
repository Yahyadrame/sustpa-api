import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { eq } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { v2 as cloudinary } from 'cloudinary';
// Import dynamique de pdfmake pour éviter les problèmes de types
let PdfPrinterModule: unknown;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  PdfPrinterModule = require('pdfmake');
} catch {
  throw new Error('pdfmake is required but not installed');
}
import type { TDocumentDefinitions, TableCell } from 'pdfmake/interfaces';
import { Readable } from 'stream';
import * as https from 'https';
import * as http from 'http';

import { DRIZZLE_TOKEN } from '../../database/database.module';
import * as schema from '../../database/schemas/index';
import { defenses, juryMembers } from '../../database/schemas/jury.schema';
import { projects } from '../../database/schemas/projects.schema';
import { users } from '../../database/schemas/auth.schema';

import type { JwtPayload } from '../auth/strategies/jwt.strategy';

// Polices pdfmake (Roboto inclus dans le package)
const pdfMakeFontsPath = require.resolve('pdfmake/build/vfs_fonts');
const fonts = {
  Roboto: {
    normal: pdfMakeFontsPath,
    bold: pdfMakeFontsPath,
    italics: pdfMakeFontsPath,
    bolditalics: pdfMakeFontsPath,
  },
};

const JURY_ROLE_LABEL: Record<string, string> = {
  PRESIDENT: 'Président',
  RAPPORTEUR: 'Rapporteur',
  EXAMINATEUR: 'Examinateur',
  ENCADRANT: 'Encadrant',
};

@Injectable()
export class DefenseMinutesService {
  constructor(
    @Inject(DRIZZLE_TOKEN)
    private readonly db: NodePgDatabase<typeof schema>,
    private readonly config: ConfigService,
  ) {
    // Configurer Cloudinary
    cloudinary.config({
      cloud_name: this.config.get('CLOUDINARY_CLOUD_NAME'),
      api_key: this.config.get('CLOUDINARY_API_KEY'),
      api_secret: this.config.get('CLOUDINARY_API_SECRET'),
    });
  }

  // ─── Générer le PV PDF et l'uploader sur Cloudinary ──────────────────────
  async generateMinutes(actor: JwtPayload, defenseId: string): Promise<void> {
    if (!['RESPONSIBLE', 'ADMIN'].includes(actor.role)) {
      throw new ForbiddenException(
        'Seul le Responsable peut générer le procès-verbal',
      );
    }

    // Charger la soutenance avec ses relations
    const [defense] = await this.db
      .select()
      .from(defenses)
      .where(eq(defenses.id, defenseId))
      .limit(1);

    if (!defense) throw new NotFoundException('Soutenance introuvable');

    if (defense.finalGrade === null) {
      throw new BadRequestException(
        'La note finale doit être saisie avant de générer le procès-verbal',
      );
    }

    // Charger le projet et l'étudiant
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
      .select({
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
      })
      .from(users)
      .where(eq(users.id, project.studentId))
      .limit(1);

    // Charger les membres du jury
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

    // ─── Construction du document PDF ──────────────────────────────────────
    const dateStr = defense.scheduledAt
      ? new Date(defense.scheduledAt).toLocaleDateString('fr-FR', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
      : '—';

    const timeStr = defense.scheduledAt
      ? new Date(defense.scheduledAt).toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit',
        })
      : '—';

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
      pageMargins: [60, 60, 60, 60],
      defaultStyle: { font: 'Roboto', fontSize: 11, lineHeight: 1.4 },
      content: [
        // En-tête
        {
          text: 'UNIVERSITÉ — DÉPARTEMENT INFORMATIQUE',
          style: 'header',
          alignment: 'center',
        },
        {
          text: 'PROCÈS-VERBAL DE SOUTENANCE',
          style: 'title',
          alignment: 'center',
          margin: [0, 8, 0, 4],
        },
        {
          canvas: [
            {
              type: 'line',
              x1: 0,
              y1: 0,
              x2: 475,
              y2: 0,
              lineWidth: 1.5,
              lineColor: '#2563eb',
            },
          ],
          margin: [0, 0, 0, 16],
        },

        // Informations projet
        { text: 'INFORMATIONS DU PROJET', style: 'sectionTitle' },
        {
          table: {
            widths: [140, '*'],
            body: [
              [
                { text: 'Titre du projet', style: 'cellLabel' },
                { text: project.title, style: 'cellValue' },
              ],
              [
                { text: 'Type', style: 'cellLabel' },
                { text: project.type, style: 'cellValue' },
              ],
              [
                { text: 'Année académique', style: 'cellLabel' },
                { text: project.academicYear, style: 'cellValue' },
              ],
              [
                { text: 'Étudiant', style: 'cellLabel' },
                {
                  text: student
                    ? `${student.firstName} ${student.lastName}`
                    : '—',
                  style: 'cellValue',
                },
              ],
            ],
          },
          layout: 'lightHorizontalLines',
          margin: [0, 4, 0, 16],
        },

        // Informations soutenance
        { text: 'INFORMATIONS DE LA SOUTENANCE', style: 'sectionTitle' },
        {
          table: {
            widths: [140, '*'],
            body: [
              [
                { text: 'Date', style: 'cellLabel' },
                { text: dateStr, style: 'cellValue' },
              ],
              [
                { text: 'Heure', style: 'cellLabel' },
                { text: timeStr, style: 'cellValue' },
              ],
              [
                { text: 'Salle', style: 'cellLabel' },
                { text: defense.room ?? '—', style: 'cellValue' },
              ],
            ],
          },
          layout: 'lightHorizontalLines',
          margin: [0, 4, 0, 16],
        },

        // Composition du jury
        { text: 'COMPOSITION DU JURY', style: 'sectionTitle' },
        {
          table: {
            widths: ['*', 100, 60, 80],
            headerRows: 1,
            body: [
              [
                { text: 'Nom', style: 'tableHeader' },
                { text: 'Rôle', style: 'tableHeader' },
                { text: 'Note', style: 'tableHeader' },
                { text: 'Commentaire', style: 'tableHeader' },
              ],
              ...(() => {
                const rows: any[][] = [];
                for (const j of juryList) {
                  rows.push([
                    {
                      text: j.firstName
                        ? `${j.firstName} ${j.lastName ?? ''}`
                        : '—',
                      style: 'cellValue',
                    },
                    {
                      text:
                        JURY_ROLE_LABEL[j.juryRole ?? ''] ?? j.juryRole ?? '—',
                      style: 'cellValue',
                    },
                    {
                      text:
                        j.juryRole === 'ENCADRANT'
                          ? 'N/A'
                          : j.grade !== null
                            ? `${j.grade}/20`
                            : '—',
                      style: 'cellValue',
                      alignment: 'center',
                    },
                    {
                      text: j.comment ?? '—',
                      style: 'cellValue',
                      fontSize: 9,
                    },
                  ]);
                }
                return rows;
              })(),
            ] as TableCell[][],
          },
          layout: 'lightHorizontalLines',
          margin: [0, 4, 0, 16],
        },

        // Résultat final
        { text: 'RÉSULTAT FINAL', style: 'sectionTitle' },
        {
          table: {
            widths: [140, '*'],
            body: [
              [
                { text: 'Note finale', style: 'cellLabel' },
                {
                  text: `${defense.finalGrade}/20 — ${mentionLabel}`,
                  style: 'cellValueBold',
                },
              ],
              ...(defense.remarks
                ? [
                    [
                      { text: 'Remarques officielles', style: 'cellLabel' },
                      { text: defense.remarks, style: 'cellValue' },
                    ],
                  ]
                : []),
            ],
          },
          layout: 'lightHorizontalLines',
          margin: [0, 4, 0, 24],
        },

        // Signatures
        { text: 'SIGNATURES', style: 'sectionTitle' },
        {
          columns: [
            {
              width: '*',
              stack: [
                {
                  text: 'Président du jury',
                  style: 'signatureLabel',
                  alignment: 'center',
                },
                {
                  canvas: [
                    {
                      type: 'line',
                      x1: 20,
                      y1: 40,
                      x2: 140,
                      y2: 40,
                      lineWidth: 0.5,
                      lineColor: '#94a3b8',
                    },
                  ],
                },
              ],
            },
            {
              width: '*',
              stack: [
                {
                  text: 'Responsable de filière',
                  style: 'signatureLabel',
                  alignment: 'center',
                },
                {
                  canvas: [
                    {
                      type: 'line',
                      x1: 20,
                      y1: 40,
                      x2: 140,
                      y2: 40,
                      lineWidth: 0.5,
                      lineColor: '#94a3b8',
                    },
                  ],
                },
              ],
            },
          ],
          margin: [0, 8, 0, 0],
        },

        // Pied de page
        {
          text: `Document généré le ${new Date().toLocaleDateString('fr-FR')} — SUSTPA`,
          style: 'footer',
          alignment: 'center',
          margin: [0, 32, 0, 0],
        },
      ],
      styles: {
        header: { fontSize: 12, bold: true, color: '#1e293b' },
        title: { fontSize: 16, bold: true, color: '#2563eb' },
        sectionTitle: {
          fontSize: 10,
          bold: true,
          color: '#64748b',
          margin: [0, 0, 0, 6],
        },
        tableHeader: {
          fontSize: 10,
          bold: true,
          fillColor: '#f1f5f9',
          color: '#334155',
        },
        cellLabel: { fontSize: 10, bold: true, color: '#64748b' },
        cellValue: { fontSize: 10, color: '#1e293b' },
        cellValueBold: { fontSize: 11, bold: true, color: '#15803d' },
        signatureLabel: { fontSize: 9, color: '#94a3b8', margin: [0, 0, 0, 4] },
        footer: { fontSize: 8, color: '#94a3b8', italics: true },
      },
    };

    // ─── Génération du buffer PDF ────────────────────────────────────────────
    if (typeof PdfPrinterModule !== 'function') {
      throw new Error('PdfPrinterModule is not a valid constructor');
    }

    // Define a local type to describe pdfDoc
    type PdfDocumentLike = {
      on(
        event: 'data' | 'end' | 'error',
        handler: (arg?: unknown) => void,
      ): void;
      end(): void;
    };

    // Using unknown to avoid type issues with dynamic require
    const PrinterClass = PdfPrinterModule as {
      new (fonts: Record<string, Record<string, string>>): {
        createPdfKitDocument(definition: unknown): PdfDocumentLike;
      };
    };

    const printer = new PrinterClass(fonts);
    const pdfDoc = printer.createPdfKitDocument(docDefinition);

    const chunks: Buffer[] = [];
    await new Promise<void>((resolve, reject) => {
      pdfDoc.on('data', (chunk: unknown) => {
        if (Buffer.isBuffer(chunk)) {
          chunks.push(chunk);
        }
      });
      pdfDoc.on('end', () => {
        resolve();
      });
      pdfDoc.on('error', (error: unknown) => {
        reject(error instanceof Error ? error : new Error(String(error)));
      });
      pdfDoc.end();
    });

    const pdfBuffer = Buffer.concat(chunks);

    // ─── Upload Cloudinary ────────────────────────────────────────────────────
    const publicId = `sustpa/pv/${defenseId}`;
    const uploadResult = await new Promise<{ secure_url: string }>(
      (resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            resource_type: 'raw',
            public_id: publicId,
            format: 'pdf',
            overwrite: true,
          },
          (error: any, result: any) => {
            if (error) reject(error as Error);
            else resolve(result as { secure_url: string });
          },
        );
        uploadStream.end(pdfBuffer);
      },
    );

    // ─── Stocker l'URL dans la base ──────────────────────────────────────────
    await this.db
      .update(defenses)
      .set({ minutesUrl: uploadResult.secure_url, updatedAt: new Date() })
      .where(eq(defenses.id, defenseId));
  }

  // ─── Streamer le PV PDF depuis Cloudinary ─────────────────────────────────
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
      .select({ minutesUrl: defenses.minutesUrl })
      .from(defenses)
      .where(eq(defenses.id, defenseId))
      .limit(1);

    if (!defense) throw new NotFoundException('Soutenance introuvable');
    if (!defense.minutesUrl) {
      throw new BadRequestException(
        "Le procès-verbal n'a pas encore été généré",
      );
    }

    // Stream depuis Cloudinary via le proxy NestJS
    // Même pattern que le streaming des livrables
    const fileBuffer = await new Promise<Buffer>((resolve, reject) => {
      const protocol = defense.minutesUrl!.startsWith('https') ? https : http;
      protocol.get(defense.minutesUrl!, (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => resolve(Buffer.concat(chunks)));
        res.on('error', reject);
      });
    });

    const readable = Readable.from(fileBuffer);
    return new StreamableFile(readable, {
      type: 'application/pdf',
      disposition: `attachment; filename="pv_soutenance_${defenseId}.pdf"`,
    });
  }
}
