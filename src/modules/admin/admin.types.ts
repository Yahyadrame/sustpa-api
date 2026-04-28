// MODIFIÉ : totalDeptHeads renommé totalResponsibles
export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  totalStudents: number;
  totalTeachers: number;
  totalDeptHeads: number; // conservé pour compatibilité frontend — représente désormais les RESPONSIBLE
  totalJury: number;
  totalProjects: number;
  projectsByStatus: Record<string, number>;
  recentUsers: Array<{
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
    createdAt: Date;
  }>;
}

export interface AuditEntry {
  id: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata: string | null;
  createdAt: Date;
  actor: { firstName: string; lastName: string; email: string } | null;
}

export interface PaginatedAudit {
  data: AuditEntry[];
  total: number;
  page: number;
  limit: number;
}
