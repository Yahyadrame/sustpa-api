import { z } from 'zod';
export declare const AppreciationSchema: z.ZodObject<{
    label: z.ZodString;
    value: z.ZodString;
}, z.core.$strip>;
export declare const GeneratePvDtoSchema: z.ZodObject<{
    projectType: z.ZodEnum<{
        PFE: "PFE";
        MEMOIRE: "MEMOIRE";
        THESE: "THESE";
    }>;
    manualFields: z.ZodObject<{
        resume: z.ZodOptional<z.ZodString>;
        deroulement: z.ZodOptional<z.ZodString>;
        observations: z.ZodOptional<z.ZodString>;
        recommandations: z.ZodOptional<z.ZodString>;
        commentairesDecision: z.ZodOptional<z.ZodString>;
        appreciations: z.ZodOptional<z.ZodArray<z.ZodObject<{
            label: z.ZodString;
            value: z.ZodString;
        }, z.core.$strip>>>;
    }, z.core.$strip>;
    theseSpecific: z.ZodOptional<z.ZodObject<{
        mentionThese: z.ZodEnum<{
            HONORABLE: "HONORABLE";
            TRES_HONORABLE: "TRES_HONORABLE";
            TRES_HONORABLE_FELICITATIONS: "TRES_HONORABLE_FELICITATIONS";
            AJOURNEE: "AJOURNEE";
        }>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type GeneratePvDto = z.infer<typeof GeneratePvDtoSchema>;
