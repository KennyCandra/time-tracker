import { randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';
import { Profile } from '../../entities';
import { badRequest, notFound } from '../../lib/errors';
import { BUCKETS, SIGNED_URL_TTL_SECONDS, supabaseAdmin, publicFileUrl } from '../../lib/supabase';
import type { ProfileDto, UserListItem } from './schemas';

const AVATAR_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export class ProfileService {
  constructor(private readonly db: DataSource) {}

  private get repo() {
    return this.db.getRepository(Profile);
  }

  async getById(id: string): Promise<Profile> {
    const profile = await this.repo.findOneBy({ id });
    if (!profile) throw notFound('Profile not found');
    return profile;
  }

  async toDto(profile: Profile): Promise<ProfileDto> {
    return {
      id: profile.id,
      name: profile.name,
      email: profile.email,
      role: profile.role,
      weeklyTargetHours: profile.weeklyTargetHours,
      avatarUrl: await this.signedAvatarUrl(profile.avatarPath),
    };
  }

  async getDto(id: string): Promise<ProfileDto> {
    return this.toDto(await this.getById(id));
  }

  async listEmployees(): Promise<UserListItem[]> {
    const rows = await this.repo.find({ order: { name: 'ASC' } });
    return rows.map(({ id, name, email, role, weeklyTargetHours }) => ({ id, name, email, role, weeklyTargetHours }));
  }

  async uploadAvatar(userId: string, file: { mimetype: string; data: Buffer }): Promise<ProfileDto> {
    const ext = AVATAR_TYPES[file.mimetype];
    if (!ext) throw badRequest('Avatar must be a JPEG, PNG or WebP image');
    if (file.data.byteLength > MAX_AVATAR_BYTES) throw badRequest('Avatar must be 2 MB or smaller');

    const profile = await this.getById(userId);
    // Folder per user matches the storage RLS policy `(foldername(name))[1] = auth.uid()`.
    const path = `${userId}/${randomUUID()}.${ext}`;

    const { error } = await supabaseAdmin.storage
      .from(BUCKETS.avatars)
      .upload(path, file.data, { contentType: file.mimetype, upsert: false });
    if (error) throw new Error(`Avatar upload failed: ${error.message}`);

    const previous = profile.avatarPath;
    profile.avatarPath = path;
    await this.repo.save(profile);
    if (previous) await supabaseAdmin.storage.from(BUCKETS.avatars).remove([previous]);

    return this.toDto(profile);
  }

  private async signedAvatarUrl(path: string | null): Promise<string | null> {
    if (!path) return null;
    const { data } = await supabaseAdmin.storage.from(BUCKETS.avatars).createSignedUrl(path, SIGNED_URL_TTL_SECONDS);
    return data ? publicFileUrl(data.signedUrl) : null;
  }
}
