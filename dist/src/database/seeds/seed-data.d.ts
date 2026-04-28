export declare function getSeedData(): Promise<{
    SEED_USERS: {
        id: string;
        firstName: string;
        lastName: string;
        email: string;
        passwordHash: string;
        role: "ADMIN";
        isActive: boolean;
        isFirstLogin: boolean;
    }[];
    SEED_TEACHER_PROFILES: never[];
    SEED_STUDENT_PROFILES: never[];
    SEED_PROJECTS: never[];
    SEED_MILESTONES: never[];
}>;
