import { Injectable } from '@nestjs/common';
import { TDocumentDefinitions } from 'pdfmake/interfaces';
const PdfPrinter = require('pdfmake/js/Printer').default;

@Injectable()
export class PDFGeneratorService {
  private printer: any;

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

  async generateDynamicPV(data: any, type: 'PFE' | 'MEMOIRE' | 'THESE'): Promise<Buffer> {
    let docDefinition: TDocumentDefinitions;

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
    const chunks: Buffer[] = [];
    return new Promise((resolve, reject) => {
      pdfDoc.on('data', (chunk) => chunks.push(chunk));
      pdfDoc.on('end', () => resolve(Buffer.concat(chunks)));
      pdfDoc.on('error', reject);
      pdfDoc.end();
    });
  }

  private getBaseStyles() {
    return {
      title: { fontSize: 18, bold: true, alignment: 'center' as const, margin: [0, 0, 0, 10] as [number, number, number, number] },
      section: { fontSize: 12, bold: true, margin: [0, 10, 0, 5] as [number, number, number, number], decoration: 'underline' as const },
      normal: { fontSize: 11, margin: [0, 2, 0, 2] as [number, number, number, number] },
    };
  }

  private getPfeDefinition(data: any): TDocumentDefinitions {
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
        ...data.jury.rapporteurs.map((r: string) => `Rapporteur : ${r}`),
        ...data.jury.examinateurs.map((e: string) => `Examinateur : ${e}`),
        { text: 'Déroulement', style: 'section' },
        fields.deroulement || '',
        { text: 'Décision', style: 'section' },
        `Note : ${data.defense.grade}/20 - Mention : ${data.defense.mention} ${fields.commentairesDecision || ''}`,
      ],
      styles: this.getBaseStyles(),
    };
  }

  private getMemoireDefinition(data: any): TDocumentDefinitions {
    const fields = data.manualFields || {};
    return {
      content: [
        { text: 'PROCÈS-VERBAL DE SOUTENANCE DE MÉMOIRE DE MASTER', style: 'title' },
        { text: `Candidat : ${data.student.fullName}`, style: 'normal' },
        { text: `Titre : ${data.project.title}`, style: 'normal' },
        { text: 'Appréciations', style: 'section' },
        ...(fields.appreciations || []).map((a: any) => `${a.label} : ${a.value}`),
        { text: 'Décision', style: 'section' },
        `Note : ${data.defense.grade}/20 - Mention : ${data.defense.mention} ${fields.commentairesDecision || ''}`,
      ],
      styles: this.getBaseStyles(),
    };
  }

  private getTheseDefinition(data: any): TDocumentDefinitions {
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
}
