"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PVGeneratorService = void 0;
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const node_postgres_1 = require("drizzle-orm/node-postgres");
const database_module_1 = require("../../database/database.module");
const jury_schema_1 = require("../../database/schemas/jury.schema");
let PVGeneratorService = class PVGeneratorService {
    db;
    constructor(db) {
        this.db = db;
    }
    async getPVData(defenseId) {
        const defense = await this.db.query.defenses.findFirst({
            where: (0, drizzle_orm_1.eq)(jury_schema_1.defenses.id, defenseId),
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
            throw new common_1.NotFoundException('Soutenance non trouvée');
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
    calculateMention(grade) {
        if (grade === null)
            return 'N/A';
        if (grade >= 16)
            return 'Très Bien';
        if (grade >= 14)
            return 'Bien';
        if (grade >= 12)
            return 'Assez Bien';
        if (grade >= 10)
            return 'Passable';
        return 'Ajourné';
    }
};
exports.PVGeneratorService = PVGeneratorService;
exports.PVGeneratorService = PVGeneratorService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_module_1.DRIZZLE_TOKEN)),
    __metadata("design:paramtypes", [node_postgres_1.NodePgDatabase])
], PVGeneratorService);
//# sourceMappingURL=pv-generator.service.js.map