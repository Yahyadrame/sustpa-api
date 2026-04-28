import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { DRIZZLE_TOKEN } from '../../database/database.module';
import * as schema from '../../database/schemas/index';
import { users } from '../../database/schemas/auth.schema';
import {
  studentProfiles,
  teacherProfiles,
} from '../../database/schemas/profiles.schema';
import { CloudinaryService } from '../deliverables/cloudinary.service';

import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import type { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class ProfileService {
  constructor(
    @Inject(DRIZZLE_TOKEN)
    private readonly db: NodePgDatabase<typeof schema>,
    private readonly cloudinary: CloudinaryService,
  ) {}

  // ─── Récupérer son profil complet ─────────────────────────────────────────
  async getMyProfile(actor: JwtPayload) {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, actor.sub))
      .limit(1);

    if (!user) throw new NotFoundException('Utilisateur introuvable');

    // CORRECTION BUG 4 : la colonne s'appelle `passwordHash` dans auth.schema
    // (pas `password`) — filtrer le bon nom de clé
    const safeUser = Object.fromEntries(
      Object.entries(user).filter(([key]) => key !== 'passwordHash'),
    );

    let profile: Record<string, unknown> = {};

    if (actor.role === 'STUDENT') {
      const [sp] = await this.db
        .select()
        .from(studentProfiles)
        .where(eq(studentProfiles.userId, actor.sub))
        .limit(1);
      if (sp) profile = sp as unknown as Record<string, unknown>;
    }

    if (['TEACHER', 'RESPONSIBLE', 'JURY_MEMBER'].includes(actor.role)) {
      const [tp] = await this.db
        .select()
        .from(teacherProfiles)
        .where(eq(teacherProfiles.userId, actor.sub))
        .limit(1);
      if (tp) profile = tp as unknown as Record<string, unknown>;
    }

    return { ...safeUser, profile };
  }

  // ─── Mettre à jour son profil ─────────────────────────────────────────────
  async updateMyProfile(actor: JwtPayload, dto: UpdateProfileDto) {
    // Champs utilisateur de base
    const userFields: Partial<{ firstName: string; lastName: string }> = {};
    if (dto.firstName) userFields.firstName = dto.firstName;
    if (dto.lastName) userFields.lastName = dto.lastName;

    if (Object.keys(userFields).length > 0) {
      await this.db
        .update(users)
        .set({ ...userFields, updatedAt: new Date() })
        .where(eq(users.id, actor.sub));
    }

    // Profil étudiant
    // CORRECTION BUG 1 : `field` (pas `filiere`), `promotion` optionnel
    if (actor.role === 'STUDENT') {
      const studentFields: Record<string, unknown> = {};
      if (dto.level) studentFields.level = dto.level;
      if (dto.field) studentFields.field = dto.field; // CORRECTION
      if (dto.promotion) studentFields.promotion = dto.promotion;

      if (Object.keys(studentFields).length > 0) {
        await this.db
          .update(studentProfiles)
          .set(studentFields as Partial<typeof studentProfiles.$inferInsert>)
          .where(eq(studentProfiles.userId, actor.sub));
      }
    }

    // Profil enseignant
    // CORRECTION BUG 1+3 : `specialty` (pas `specialite`), `department` optionnel
    // CORRECTION BUG 2+3 : `maxProjects` rest String (pas Number)
    if (['TEACHER', 'RESPONSIBLE'].includes(actor.role)) {
      const teacherFields: Record<string, unknown> = {};
      if (dto.grade) teacherFields.grade = dto.grade;
      if (dto.specialty) teacherFields.specialty = dto.specialty; // CORRECTION
      if (dto.department) teacherFields.department = dto.department;
      if (dto.maxProjects !== undefined) {
        teacherFields.maxProjects = String(dto.maxProjects); // CORRECTION BUG 2
      }

      if (Object.keys(teacherFields).length > 0) {
        await this.db
          .update(teacherProfiles)
          .set(teacherFields as Partial<typeof teacherProfiles.$inferInsert>)
          .where(eq(teacherProfiles.userId, actor.sub));
      }
    }

    return this.getMyProfile(actor);
  }

  // ─── Upload avatar ────────────────────────────────────────────────────────
  async uploadAvatar(actor: JwtPayload, file: Express.Multer.File) {
    const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
    if (!ALLOWED.includes(file.mimetype)) {
      throw new ForbiddenException('Format non autorisé (JPEG, PNG, WebP)');
    }

    if (file.size > 3 * 1024 * 1024) {
      throw new ForbiddenException('Image trop volumineuse (max 3 Mo)');
    }

    // Supprimer l'ancien avatar Cloudinary si existant
    const [existing] = await this.db
      .select({ avatarUrl: users.avatarUrl })
      .from(users)
      .where(eq(users.id, actor.sub))
      .limit(1);

    if (existing?.avatarUrl) {
      const parts = existing.avatarUrl.split('/');
      const fileWithExt = parts[parts.length - 1];
      const folder = parts[parts.length - 2];
      const publicId = `${folder}/${fileWithExt.split('.')[0]}`;
      await this.cloudinary.deleteFile(publicId).catch(() => {
        // Non bloquant — on continue même si la suppression échoue
      });
    }

    const folder = 'sustpa/avatars';
    const filename = `avatar_${actor.sub}_${Date.now()}`;

    const uploaded = await this.cloudinary.uploadBuffer(
      file.buffer,
      filename,
      folder,
    );

    await this.db
      .update(users)
      .set({ avatarUrl: uploaded.secure_url, updatedAt: new Date() })
      .where(eq(users.id, actor.sub));

    return { avatarUrl: uploaded.secure_url };
  }

  // ─── Supprimer son avatar ─────────────────────────────────────────────────
  async removeAvatar(actor: JwtPayload) {
    await this.db
      .update(users)
      .set({ avatarUrl: null, updatedAt: new Date() })
      .where(eq(users.id, actor.sub));

    return { message: 'Avatar supprimé' };
  }
}
