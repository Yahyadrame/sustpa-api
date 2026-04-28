"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DefenseMinutesService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const drizzle_orm_1 = require("drizzle-orm");
const node_postgres_1 = require("drizzle-orm/node-postgres");
const cloudinary_1 = require("cloudinary");
let PdfPrinterModule;
try {
    PdfPrinterModule = require('pdfmake');
}
catch {
    throw new Error('pdfmake is required but not installed');
}
const stream_1 = require("stream");
const https = __importStar(require("https"));
const http = __importStar(require("http"));
const database_module_1 = require("../../database/database.module");
const jury_schema_1 = require("../../database/schemas/jury.schema");
const projects_schema_1 = require("../../database/schemas/projects.schema");
const auth_schema_1 = require("../../database/schemas/auth.schema");
const pdfMakeFontsPath = require.resolve('pdfmake/build/vfs_fonts');
const fonts = {
    Roboto: {
        normal: pdfMakeFontsPath,
        bold: pdfMakeFontsPath,
        italics: pdfMakeFontsPath,
        bolditalics: pdfMakeFontsPath,
    },
};
const JURY_ROLE_LABEL = {
    PRESIDENT: 'Président',
    RAPPORTEUR: 'Rapporteur',
    EXAMINATEUR: 'Examinateur',
    ENCADRANT: 'Encadrant',
};
let DefenseMinutesService = class DefenseMinutesService {
    db;
    config;
    constructor(db, config) {
        this.db = db;
        this.config = config;
        cloudinary_1.v2.config({
            cloud_name: this.config.get('CLOUDINARY_CLOUD_NAME'),
            api_key: this.config.get('CLOUDINARY_API_KEY'),
            api_secret: this.config.get('CLOUDINARY_API_SECRET'),
        });
    }
    async generateMinutes(actor, defenseId) {
        if (!['RESPONSIBLE', 'ADMIN'].includes(actor.role)) {
            throw new common_1.ForbiddenException('Seul le Responsable peut générer le procès-verbal');
        }
        const [defense] = await this.db
            .select()
            .from(jury_schema_1.defenses)
            .where((0, drizzle_orm_1.eq)(jury_schema_1.defenses.id, defenseId))
            .limit(1);
        if (!defense)
            throw new common_1.NotFoundException('Soutenance introuvable');
        if (defense.finalGrade === null) {
            throw new common_1.BadRequestException('La note finale doit être saisie avant de générer le procès-verbal');
        }
        const [project] = await this.db
            .select({
            id: projects_schema_1.projects.id,
            title: projects_schema_1.projects.title,
            type: projects_schema_1.projects.type,
            academicYear: projects_schema_1.projects.academicYear,
            studentId: projects_schema_1.projects.studentId,
        })
            .from(projects_schema_1.projects)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, defense.projectId))
            .limit(1);
        if (!project)
            throw new common_1.NotFoundException('Projet introuvable');
        const [student] = await this.db
            .select({
            firstName: auth_schema_1.users.firstName,
            lastName: auth_schema_1.users.lastName,
            email: auth_schema_1.users.email,
        })
            .from(auth_schema_1.users)
            .where((0, drizzle_orm_1.eq)(auth_schema_1.users.id, project.studentId))
            .limit(1);
        const juryList = await this.db
            .select({
            juryRole: jury_schema_1.juryMembers.juryRole,
            grade: jury_schema_1.juryMembers.grade,
            comment: jury_schema_1.juryMembers.comment,
            firstName: auth_schema_1.users.firstName,
            lastName: auth_schema_1.users.lastName,
        })
            .from(jury_schema_1.juryMembers)
            .leftJoin(auth_schema_1.users, (0, drizzle_orm_1.eq)(jury_schema_1.juryMembers.teacherId, auth_schema_1.users.id))
            .where((0, drizzle_orm_1.eq)(jury_schema_1.juryMembers.defenseId, defenseId));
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
            if (g >= 16)
                return 'Très Bien';
            if (g >= 14)
                return 'Bien';
            if (g >= 12)
                return 'Assez Bien';
            if (g >= 10)
                return 'Passable';
            return 'Insuffisant';
        })();
        const docDefinition = {
            pageSize: 'A4',
            pageMargins: [60, 60, 60, 60],
            defaultStyle: { font: 'Roboto', fontSize: 11, lineHeight: 1.4 },
            content: [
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
                                const rows = [];
                                for (const j of juryList) {
                                    rows.push([
                                        {
                                            text: j.firstName
                                                ? `${j.firstName} ${j.lastName ?? ''}`
                                                : '—',
                                            style: 'cellValue',
                                        },
                                        {
                                            text: JURY_ROLE_LABEL[j.juryRole ?? ''] ?? j.juryRole ?? '—',
                                            style: 'cellValue',
                                        },
                                        {
                                            text: j.juryRole === 'ENCADRANT'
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
                        ],
                    },
                    layout: 'lightHorizontalLines',
                    margin: [0, 4, 0, 16],
                },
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
        if (typeof PdfPrinterModule !== 'function') {
            throw new Error('PdfPrinterModule is not a valid constructor');
        }
        const PrinterClass = PdfPrinterModule;
        const printer = new PrinterClass(fonts);
        const pdfDoc = printer.createPdfKitDocument(docDefinition);
        const chunks = [];
        await new Promise((resolve, reject) => {
            pdfDoc.on('data', (chunk) => {
                if (Buffer.isBuffer(chunk)) {
                    chunks.push(chunk);
                }
            });
            pdfDoc.on('end', () => {
                resolve();
            });
            pdfDoc.on('error', (error) => {
                reject(error instanceof Error ? error : new Error(String(error)));
            });
            pdfDoc.end();
        });
        const pdfBuffer = Buffer.concat(chunks);
        const publicId = `sustpa/pv/${defenseId}`;
        const uploadResult = await new Promise((resolve, reject) => {
            const uploadStream = cloudinary_1.v2.uploader.upload_stream({
                resource_type: 'raw',
                public_id: publicId,
                format: 'pdf',
                overwrite: true,
            }, (error, result) => {
                if (error)
                    reject(error);
                else
                    resolve(result);
            });
            uploadStream.end(pdfBuffer);
        });
        await this.db
            .update(jury_schema_1.defenses)
            .set({ minutesUrl: uploadResult.secure_url, updatedAt: new Date() })
            .where((0, drizzle_orm_1.eq)(jury_schema_1.defenses.id, defenseId));
    }
    async streamMinutes(actor, defenseId) {
        if (!['RESPONSIBLE', 'ADMIN', 'TEACHER', 'JURY_MEMBER'].includes(actor.role)) {
            throw new common_1.ForbiddenException('Accès refusé');
        }
        const [defense] = await this.db
            .select({ minutesUrl: jury_schema_1.defenses.minutesUrl })
            .from(jury_schema_1.defenses)
            .where((0, drizzle_orm_1.eq)(jury_schema_1.defenses.id, defenseId))
            .limit(1);
        if (!defense)
            throw new common_1.NotFoundException('Soutenance introuvable');
        if (!defense.minutesUrl) {
            throw new common_1.BadRequestException("Le procès-verbal n'a pas encore été généré");
        }
        const fileBuffer = await new Promise((resolve, reject) => {
            const protocol = defense.minutesUrl.startsWith('https') ? https : http;
            protocol.get(defense.minutesUrl, (res) => {
                const chunks = [];
                res.on('data', (chunk) => chunks.push(chunk));
                res.on('end', () => resolve(Buffer.concat(chunks)));
                res.on('error', reject);
            });
        });
        const readable = stream_1.Readable.from(fileBuffer);
        return new common_1.StreamableFile(readable, {
            type: 'application/pdf',
            disposition: `attachment; filename="pv_soutenance_${defenseId}.pdf"`,
        });
    }
};
exports.DefenseMinutesService = DefenseMinutesService;
exports.DefenseMinutesService = DefenseMinutesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_module_1.DRIZZLE_TOKEN)),
    __metadata("design:paramtypes", [node_postgres_1.NodePgDatabase,
        config_1.ConfigService])
], DefenseMinutesService);
//# sourceMappingURL=defense-minutes.service.js.map