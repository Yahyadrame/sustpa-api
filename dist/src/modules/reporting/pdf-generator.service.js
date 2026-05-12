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
Object.defineProperty(exports, "__esModule", { value: true });
exports.PDFGeneratorService = void 0;
const common_1 = require("@nestjs/common");
const PdfPrinter = require('pdfmake/js/Printer').default;
let PDFGeneratorService = class PDFGeneratorService {
    printer;
    constructor() {
        const fonts = {
            Roboto: {
                normal: 'node_modules/pdfmake/fonts/Roboto/Roboto-Regular.ttf',
                bold: 'node_modules/pdfmake/fonts/Roboto/Roboto-Medium.ttf',
                italics: 'node_modules/pdfmake/fonts/Roboto/Roboto-Italic.ttf',
                bolditalics: 'node_modules/pdfmake/fonts/Roboto/Roboto-MediumItalic.ttf',
            },
        };
        this.printer = new PdfPrinter(fonts);
    }
    async generateDynamicPV(data, type) {
        let docDefinition;
        switch (type) {
            case 'THESE':
                docDefinition = this.getTheseDefinition(data);
                break;
            case 'MEMOIRE':
                docDefinition = this.getMemoireDefinition(data);
                break;
            case 'PFE':
            default:
                docDefinition = this.getPfeDefinition(data);
                break;
        }
        const pdfDoc = this.printer.createPdfKitDocument(docDefinition);
        const chunks = [];
        return new Promise((resolve, reject) => {
            pdfDoc.on('data', (chunk) => chunks.push(chunk));
            pdfDoc.on('end', () => resolve(Buffer.concat(chunks)));
            pdfDoc.on('error', reject);
            pdfDoc.end();
        });
    }
    getBaseStyles() {
        return {
            title: { fontSize: 18, bold: true, alignment: 'center', margin: [0, 0, 0, 10] },
            section: { fontSize: 12, bold: true, margin: [0, 10, 0, 5], decoration: 'underline' },
            normal: { fontSize: 11, margin: [0, 2, 0, 2] },
        };
    }
    getPfeDefinition(data) {
        const fields = data.manualFields || {};
        return {
            content: [
                { text: 'PROCÈS-VERBAL DE SOUTENANCE DE PROJET DE FIN D’ÉTUDES', style: 'title' },
                { text: `Date : ${new Date(data.defense.date).toLocaleDateString()}`, style: 'normal' },
                { text: 'Candidat', style: 'section' },
                `Nom : ${data.student.fullName}`,
                `Sujet : ${data.project.title}`,
                { text: 'Composition du jury', style: 'section' },
                `Président : ${data.jury.president}`,
                `Encadrant : ${data.jury.encadrant}`,
                ...data.jury.rapporteurs.map((r) => `Rapporteur : ${r}`),
                ...data.jury.examinateurs.map((e) => `Examinateur : ${e}`),
                { text: 'Déroulement', style: 'section' },
                fields.deroulement || '',
                { text: 'Décision', style: 'section' },
                `Note : ${data.defense.grade}/20 - Mention : ${data.defense.mention} ${fields.commentairesDecision || ''}`,
            ],
            styles: this.getBaseStyles(),
        };
    }
    getMemoireDefinition(data) {
        const fields = data.manualFields || {};
        return {
            content: [
                { text: 'PROCÈS-VERBAL DE SOUTENANCE DE MÉMOIRE DE MASTER', style: 'title' },
                { text: `Candidat : ${data.student.fullName}`, style: 'normal' },
                { text: `Titre : ${data.project.title}`, style: 'normal' },
                { text: 'Appréciations', style: 'section' },
                ...(fields.appreciations || []).map((a) => `${a.label} : ${a.value}`),
                { text: 'Décision', style: 'section' },
                `Note : ${data.defense.grade}/20 - Mention : ${data.defense.mention} ${fields.commentairesDecision || ''}`,
            ],
            styles: this.getBaseStyles(),
        };
    }
    getTheseDefinition(data) {
        const fields = data.manualFields || {};
        const mention = data.theseSpecific?.mentionThese || '';
        return {
            content: [
                { text: 'PROCÈS-VERBAL DE SOUTENANCE DE THÈSE DE DOCTORAT', style: 'title' },
                { text: `Doctorant : ${data.student.fullName}`, style: 'normal' },
                { text: `Titre : ${data.project.title}`, style: 'normal' },
                { text: 'Déroulement', style: 'section' },
                fields.deroulement || '',
                { text: 'Appréciation générale', style: 'section' },
                fields.observations || '',
                { text: 'Décision', style: 'section' },
                `Le jury décide d’attribuer le grade de Docteur. Mention : ${mention}`,
            ],
            styles: this.getBaseStyles(),
        };
    }
};
exports.PDFGeneratorService = PDFGeneratorService;
exports.PDFGeneratorService = PDFGeneratorService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [])
], PDFGeneratorService);
//# sourceMappingURL=pdf-generator.service.js.map