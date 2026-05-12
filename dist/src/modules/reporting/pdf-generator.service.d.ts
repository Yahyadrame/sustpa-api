export declare class PDFGeneratorService {
    private printer;
    constructor();
    generateDynamicPV(data: any, type: 'PFE' | 'MEMOIRE' | 'THESE'): Promise<Buffer>;
    private getBaseStyles;
    private getPfeDefinition;
    private getMemoireDefinition;
    private getTheseDefinition;
}
