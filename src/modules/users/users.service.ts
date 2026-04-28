import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { eq, desc, ilike, or } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as bcrypt from 'bcryptjs';

import { DRIZZLE_TOKEN } from '../../database/database.module';
import * as schema from '../../database/schemas/index';
import { users } from '../../database/schemas/auth.schema';
import { auditLogs } from '../../database/schemas/deliverables.schema';
import {
  studentProfiles,
  teacherProfiles,
} from '../../database/schemas/profiles.schema';

import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import type { CreateUserDto } from './dto/create-user.dto';
import type { UpdateUserDto } from './dto/update-user.dto';

const DEFAULT_PASSWORD = 'password123';

@Injectable()
export class UsersService {
  constructor(
    @Inject(DRIZZLE_TOKEN)
    private readonly db: NodePgDatabase<typeof schema>,
    private readonly mailer: MailerService,
  ) {}

  // ─── Helper audit ────────────────────────────────────────────────────────
  private async audit(
    actorId: string,
    action: string,
    entityType: string,
    entityId: string,
    metadata?: Record<string, unknown>,
  ) {
    await this.db.insert(auditLogs).values({
      actorId,
      action,
      entityType,
      entityId,
      metadata: metadata ? JSON.stringify(metadata) : null,
    });
  }

  // ─── Créer un utilisateur (ADMIN) ────────────────────────────────────────
  async createUser(actor: JwtPayload, dto: CreateUserDto) {
    if (actor.role !== 'ADMIN') {
      throw new ForbiddenException(
        "Seul l'administrateur peut créer des comptes",
      );
    }

    const [existing] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, dto.email))
      .limit(1);

    if (existing) {
      throw new ConflictException('Un compte avec cet email existe déjà');
    }

    // Validation des champs requis par rôle
    if (dto.role === 'STUDENT') {
      if (!dto.matricule || !dto.level || !dto.field) {
        throw new BadRequestException(
          'Matricule, niveau et filière sont requis pour un étudiant',
        );
      }
    }

    if (['TEACHER', 'RESPONSIBLE'].includes(dto.role)) {
      if (!dto.grade || !dto.specialty) {
        throw new BadRequestException(
          'Grade et spécialité sont requis pour un enseignant',
        );
      }
    }

    // CORRECTION : responsibleLevel obligatoire pour RESPONSIBLE
    if (dto.role === 'RESPONSIBLE' && !dto.responsibleLevel) {
      throw new BadRequestException(
        'Le niveau supervisé est obligatoire pour un responsable',
      );
    }

    // CORRECTION BUG 2 : a coluna se chama `passwordHash` no auth.schema
    // (não `password`) — bcrypt.hash est correct mas a chave no
    // objeto values deve corresponder ao nome do campo Drizzle
    const password = await bcrypt.hash(DEFAULT_PASSWORD, 12);

    const [newUser] = await this.db
      .insert(users)
      .values({
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        passwordHash: password, // CORRECTION : passwordHash (não password)
        role: dto.role,
        // isFirstLogin est dans le schema — vérifier que la colonne existe
        // Si elle n'existe pas, retirer cette ligne
        isFirstLogin: true,
      })
      .returning();

    // CORRECTION BUG 7 : les colonnes de student_profiles sont
    // `matricule`, `level`, `field`, `promotion`
    if (dto.role === 'STUDENT') {
      await this.db.insert(studentProfiles).values({
        userId: newUser.id,
        matricule: dto.matricule!,
        level: dto.level!,
        field: dto.field ?? '',
        promotion: dto.promotion ?? '',
      });
    }

    // CORRECTION BUG 8 : les colonnes de teacher_profiles sont
    // `grade`, `specialty`, `department`, `responsibleLevel`, `maxProjects`
    if (['TEACHER', 'RESPONSIBLE', 'JURY_MEMBER'].includes(dto.role)) {
      await this.db.insert(teacherProfiles).values({
        userId: newUser.id,
        grade: dto.grade ?? 'ASSISTANT',
        specialty: dto.specialty ?? '', // CORRECTION : specialty
        department: dto.department ?? '',
        // CORRECTION BUG 1 : maxProjects est VARCHAR — convertir en string
        maxProjects: String(dto.maxProjects ?? '5'),
        responsibleLevel:
          dto.role === 'RESPONSIBLE'
            ? (dto.responsibleLevel as 'LICENCE' | 'MASTER' | 'DOCTORAL')
            : null,
      });
    }

    await this.audit(actor.sub, 'USER_CREATED', 'user', newUser.id, {
      role: dto.role,
      email: dto.email,
    });

    // Retourner l'objet sans le mot de passe
    const { passwordHash: _pwd, ...safeUser } = newUser as Record<
      string,
      unknown
    >;
    void _pwd;
    return safeUser;
  }

  // ─── Lister les utilisateurs ─────────────────────────────────────────────
  async findAllUsers(actor: JwtPayload, search?: string) {
    if (!['ADMIN', 'RESPONSIBLE'].includes(actor.role)) {
      throw new ForbiddenException('Accès refusé');
    }

    const baseSelect = {
      id: users.id,
      firstName: users.firstName,
      lastName: users.lastName,
      email: users.email,
      role: users.role,
      isActive: users.isActive,
      isFirstLogin: users.isFirstLogin,
      avatarUrl: users.avatarUrl,
      createdAt: users.createdAt,
    };

    if (search) {
      return this.db
        .select(baseSelect)
        .from(users)
        .where(
          or(
            ilike(users.firstName, `%${search}%`),
            ilike(users.lastName, `%${search}%`),
            ilike(users.email, `%${search}%`),
          ),
        )
        .orderBy(desc(users.createdAt));
    }

    return this.db
      .select(baseSelect)
      .from(users)
      .orderBy(desc(users.createdAt));
  }

  // ─── Détail d'un utilisateur ─────────────────────────────────────────────
  async findUserById(actor: JwtPayload, id: string) {
    if (!['ADMIN', 'RESPONSIBLE'].includes(actor.role) && actor.sub !== id) {
      throw new ForbiddenException('Accès refusé');
    }

    const [user] = await this.db
      .select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
        role: users.role,
        isActive: users.isActive,
        isFirstLogin: users.isFirstLogin,
        avatarUrl: users.avatarUrl,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    if (!user) throw new NotFoundException('Utilisateur introuvable');

    const [studentProfile] = await this.db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, id))
      .limit(1);

    const [teacherProfile] = await this.db
      .select()
      .from(teacherProfiles)
      .where(eq(teacherProfiles.userId, id))
      .limit(1);

    return {
      ...user,
      studentProfile: studentProfile ?? null,
      teacherProfile: teacherProfile ?? null,
    };
  }

  // ─── Modifier un utilisateur ─────────────────────────────────────────────
  async updateUser(actor: JwtPayload, id: string, dto: UpdateUserDto) {
    if (actor.role !== 'ADMIN' && actor.sub !== id) {
      throw new ForbiddenException('Accès refusé');
    }

    if ((dto.role || dto.isActive !== undefined) && actor.role !== 'ADMIN') {
      throw new ForbiddenException(
        "Seul l'administrateur peut modifier le rôle",
      );
    }

    const [updated] = await this.db
      .update(users)
      .set({ ...dto, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
        role: users.role,
        isActive: users.isActive,
      });

    if (!updated) throw new NotFoundException('Utilisateur introuvable');
    return updated;
  }

  // ─── Lister les enseignants (pour affectation projets/sujets) ────────────
  async findTeachers(actor: JwtPayload) {
    if (!['ADMIN', 'RESPONSIBLE', 'STUDENT'].includes(actor.role)) {
      throw new ForbiddenException('Accès refusé');
    }

    // CORRECTION BUG 6 : retourner les données à plat avec teacherProfile
    // au lieu de { profile: teacherProfiles } qui crée un objet imbriqué
    // non aligné avec UserDetail côté frontend
    const results = await this.db
      .select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
        role: users.role,
        grade: teacherProfiles.grade,
        specialty: teacherProfiles.specialty,
        department: teacherProfiles.department,
        maxProjects: teacherProfiles.maxProjects,
        responsibleLevel: teacherProfiles.responsibleLevel,
      })
      .from(users)
      .leftJoin(teacherProfiles, eq(users.id, teacherProfiles.userId))
      .where(or(eq(users.role, 'TEACHER'), eq(users.role, 'RESPONSIBLE')))
      .orderBy(users.lastName);

    return results;
  }

  // ─── Changer le rôle d'un utilisateur ────────────────────────────────────
  async changeUserRole(
    actor: JwtPayload,
    userId: string,
    role: string,
    responsibleLevel?: string,
  ) {
    if (actor.role !== 'ADMIN') {
      throw new ForbiddenException("Réservé à l'administrateur");
    }

    if (userId === actor.sub) {
      throw new ForbiddenException(
        'Vous ne pouvez pas modifier votre propre rôle',
      );
    }

    if (role === 'RESPONSIBLE' && !responsibleLevel) {
      throw new BadRequestException(
        'Le niveau supervisé est obligatoire pour un responsable',
      );
    }

    const [user] = await this.db
      .select({ id: users.id, role: users.role, firstName: users.firstName })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) throw new NotFoundException('Utilisateur introuvable');

    await this.db
      .update(users)
      .set({
        role: role as typeof users.$inferInsert.role,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    // Mettre à jour / créer teacherProfile avec responsibleLevel si RESPONSIBLE
    if (role === 'RESPONSIBLE' && responsibleLevel) {
      const [existingProfile] = await this.db
        .select()
        .from(teacherProfiles)
        .where(eq(teacherProfiles.userId, userId))
        .limit(1);

      if (existingProfile) {
        await this.db
          .update(teacherProfiles)
          .set({
            responsibleLevel: responsibleLevel as
              | 'LICENCE'
              | 'MASTER'
              | 'DOCTORAL',
            updatedAt: new Date(),
          })
          .where(eq(teacherProfiles.userId, userId));
      } else {
        await this.db.insert(teacherProfiles).values({
          userId,
          grade: 'ASSISTANT',
          specialty: '',
          department: '',
          maxProjects: '5',
          responsibleLevel: responsibleLevel as
            | 'LICENCE'
            | 'MASTER'
            | 'DOCTORAL',
        });
      }
    }

    await this.audit(actor.sub, 'ROLE_CHANGED', 'user', userId, {
      oldRole: user.role,
      newRole: role,
      responsibleLevel: responsibleLevel ?? null,
    });

    return { message: `Rôle mis à jour : ${role}` };
  }

  // ─── Forcer réinitialisation mot de passe ────────────────────────────────
  async forcePasswordReset(actor: JwtPayload, userId: string) {
    if (actor.role !== 'ADMIN') {
      throw new ForbiddenException("Réservé à l'administrateur");
    }

    const [user] = await this.db
      .select({ id: users.id, email: users.email, firstName: users.firstName })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) throw new NotFoundException('Utilisateur introuvable');

    const password = await bcrypt.hash(DEFAULT_PASSWORD, 12);

    await this.db
      .update(users)
      .set({
        passwordHash: password,
        isFirstLogin: true,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    await this.mailer
      .sendMail({
        to: user.email,
        subject: 'SUSTPA — Réinitialisation de mot de passe requise',
        html: `
          <p>Bonjour ${user.firstName},</p>
          <p>L'administrateur a réinitialisé votre mot de passe.</p>
          <p>À votre prochaine connexion, vous serez invité(e) à définir un nouveau mot de passe.</p>
          <p>Votre mot de passe temporaire est : <strong>${DEFAULT_PASSWORD}</strong></p>
          <br/><p>L'équipe SUSTPA</p>
        `,
      })
      .catch(() => null);

    await this.audit(actor.sub, 'PASSWORD_RESET_FORCED', 'user', userId);

    return {
      message:
        "Réinitialisation forcée. L'utilisateur devra changer son mot de passe.",
    };
  }
}
