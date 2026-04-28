import { z } from 'zod';
export declare const ReportFiltersSchema: z.ZodObject<{
    academicYear: z.ZodOptional<z.ZodString>;
    type: z.ZodOptional<z.ZodEnum<{
        PFE: "PFE";
        MEMOIRE: "MEMOIRE";
        THESE: "THESE";
    }>>;
    status: z.ZodOptional<z.ZodEnum<{
        PROPOSITION: "PROPOSITION";
        EN_COURS: "EN_COURS";
        SOUMIS: "SOUMIS";
        SOUTENU: "SOUTENU";
        ARCHIVE: "ARCHIVE";
    }>>;
    format: z.ZodDefault<z.ZodEnum<{
        json: "json";
        pdf: "pdf";
        excel: "excel";
    }>>;
}, z.core.$strip>;
export type ReportFiltersDto = z.infer<typeof ReportFiltersSchema>;
