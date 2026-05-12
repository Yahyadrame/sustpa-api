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
var DefenseMinutesService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DefenseMinutesService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const drizzle_orm_1 = require("drizzle-orm");
const node_postgres_1 = require("drizzle-orm/node-postgres");
const cloudinary_1 = require("cloudinary");
const stream_1 = require("stream");
const https = __importStar(require("https"));
const http = __importStar(require("http"));
const database_module_1 = require("../../database/database.module");
const schema = __importStar(require("../../database/schemas/index"));
const jury_schema_1 = require("../../database/schemas/jury.schema");
const projects_schema_1 = require("../../database/schemas/projects.schema");
const auth_schema_1 = require("../../database/schemas/auth.schema");
const PdfPrinter = require('pdfmake/js/Printer').default;
const virtualFs = require('pdfmake/js/virtual-fs').default;
const URLResolver = require('pdfmake/js/URLResolver').default;
let DefenseMinutesService = DefenseMinutesService_1 = class DefenseMinutesService {
    db;
    config;
    logger = new common_1.Logger(DefenseMinutesService_1.name);
    constructor(db, config) {
        this.db = db;
        this.config = config;
        cloudinary_1.v2.config({
            cloud_name: this.config.get('CLOUDINARY_CLOUD_NAME'),
            api_key: this.config.get('CLOUDINARY_API_KEY'),
            api_secret: this.config.get('CLOUDINARY_API_SECRET'),
        });
    }
    async checkResponsibleAccess(actorId, projectId) {
        const [project] = await this.db
            .select({ type: projects_schema_1.projects.type })
            .from(projects_schema_1.projects)
            .where((0, drizzle_orm_1.eq)(projects_schema_1.projects.id, projectId))
            .limit(1);
        if (!project)
            return false;
        const [profile] = await this.db
            .select({ responsibleLevel: schema.teacherProfiles.responsibleLevel })
            .from(schema.teacherProfiles)
            .where((0, drizzle_orm_1.eq)(schema.teacherProfiles.userId, actorId))
            .limit(1);
        if (!profile?.responsibleLevel)
            return false;
        const PROJECT_TYPE_TO_RESPONSIBLE = {
            PFE: 'LICENCE',
            MEMOIRE: 'MASTER',
            THESE: 'DOCTORAL',
        };
        return (profile.responsibleLevel === PROJECT_TYPE_TO_RESPONSIBLE[project.type]);
    }
    async generateMinutes(actor, defenseId) {
        const [defense] = await this.db
            .select()
            .from(jury_schema_1.defenses)
            .where((0, drizzle_orm_1.eq)(jury_schema_1.defenses.id, defenseId))
            .limit(1);
        if (!defense)
            throw new common_1.NotFoundException('Soutenance introuvable');
        const juryMembersList = await this.db
            .select()
            .from(jury_schema_1.juryMembers)
            .where((0, drizzle_orm_1.eq)(jury_schema_1.juryMembers.defenseId, defenseId));
        const isPresident = juryMembersList.some((j) => j.teacherId === actor.sub && j.juryRole === 'PRESIDENT');
        const isAuthorizedRole = ['RESPONSIBLE', 'ADMIN'].includes(actor.role);
        if (!isAuthorizedRole && !isPresident) {
            throw new common_1.ForbiddenException("Vous n'êtes pas autorisé à générer le procès-verbal");
        }
        if (actor.role === 'RESPONSIBLE') {
            const isAuthorized = await this.checkResponsibleAccess(actor.sub, defense.projectId);
            if (!isAuthorized)
                throw new common_1.ForbiddenException('Accès refusé : soutenance hors de votre domaine');
        }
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
            .select({ firstName: auth_schema_1.users.firstName, lastName: auth_schema_1.users.lastName })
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
                    ul: juryList.map((j) => `${j.juryRole}: ${j.firstName} ${j.lastName}`),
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
        const chunks = [];
        await new Promise((resolve, reject) => {
            pdfDoc.on('data', (chunk) => chunks.push(chunk));
            pdfDoc.on('end', resolve);
            pdfDoc.on('error', reject);
            pdfDoc.end();
        });
        const pdfBuffer = Buffer.concat(chunks);
        const uploadResult = await new Promise((resolve, reject) => {
            const uploadStream = cloudinary_1.v2.uploader.upload_stream({
                resource_type: 'raw',
                public_id: `sustpa/pv/${defenseId}`,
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
            .select({
            minutesUrl: jury_schema_1.defenses.minutesUrl,
            projectId: jury_schema_1.defenses.projectId,
        })
            .from(jury_schema_1.defenses)
            .where((0, drizzle_orm_1.eq)(jury_schema_1.defenses.id, defenseId))
            .limit(1);
        if (!defense?.minutesUrl)
            throw new common_1.NotFoundException('PV introuvable');
        if (actor.role === 'RESPONSIBLE') {
            const isAuthorized = await this.checkResponsibleAccess(actor.sub, defense.projectId);
            if (!isAuthorized)
                throw new common_1.ForbiddenException('Accès refusé : PV hors de votre domaine');
        }
        const fileBuffer = await new Promise((resolve, reject) => {
            const protocol = defense.minutesUrl.startsWith('https') ? https : http;
            protocol.get(defense.minutesUrl, (res) => {
                const chunks = [];
                res.on('data', (c) => chunks.push(c));
                res.on('end', () => resolve(Buffer.concat(chunks)));
                res.on('error', reject);
            });
        });
        return new common_1.StreamableFile(stream_1.Readable.from(fileBuffer), {
            type: 'application/pdf',
        });
    }
};
exports.DefenseMinutesService = DefenseMinutesService;
exports.DefenseMinutesService = DefenseMinutesService = DefenseMinutesService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_module_1.DRIZZLE_TOKEN)),
    __metadata("design:paramtypes", [node_postgres_1.NodePgDatabase,
        config_1.ConfigService])
], DefenseMinutesService);
//# sourceMappingURL=defense-minutes.service.js.map