import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import type { MediaAsset } from '../src/shared/types.ts';

export const UPLOAD_DIR = path.resolve(process.cwd(), 'public', 'uploads');

export function ensureUploadDir(): void {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/x-icon': '.ico',
  'image/vnd.microsoft.icon': '.ico',
};

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max per upload
  },
  fileFilter: (_req, file, cb) => {
    const mime = (file.mimetype || '').toLowerCase();
    if (!ALLOWED_MIME_TO_EXT[mime]) {
      cb(
        new Error(
          'Unsupported image type. Allowed formats: JPG, PNG, WebP, GIF, ICO.'
        )
      );
      return;
    }
    cb(null, true);
  },
});

export function getStorageDriver(): 'local' | 's3' | 'supabase' {
  const raw = (process.env.STORAGE_DRIVER || 'local').trim().toLowerCase();
  if (raw === 's3') return 's3';
  if (raw === 'supabase') return 'supabase';
  return 'local';
}

function sanitizeBaseName(originalName: string): string {
  const parsed = path.parse(originalName || 'upload');
  const cleaned = parsed.name
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || 'image';
}

export async function saveUploadedImage(
  file: Express.Multer.File,
  altText = ''
): Promise<MediaAsset> {
  const mime = (file.mimetype || 'image/jpeg').toLowerCase();
  const ext = ALLOWED_MIME_TO_EXT[mime] || '.jpg';
  const baseName = sanitizeBaseName(file.originalname);
  const uniqueName = `${baseName}-${crypto.randomUUID().slice(0, 8)}${ext}`;
  const driver = getStorageDriver();

  // Pluggable Cloud Driver Hook (Supabase Storage)
  if (
    driver === 'supabase' &&
    process.env.SUPABASE_URL &&
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
    process.env.SUPABASE_STORAGE_BUCKET
  ) {
    const bucket = process.env.SUPABASE_STORAGE_BUCKET.trim();
    const baseUrl = process.env.SUPABASE_URL.trim().replace(/\/+$/, '');
    const uploadEndpoint = `${baseUrl}/storage/v1/object/${encodeURIComponent(
      bucket
    )}/${encodeURIComponent(uniqueName)}`;

    const res = await fetch(uploadEndpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY.trim()}`,
        'Content-Type': mime,
        'x-upsert': 'true',
      },
      body: new Uint8Array(file.buffer),
    });

    if (!res.ok) {
      throw new Error(`Cloud storage upload failed (${res.status}).`);
    }

    const publicUrl = `${baseUrl}/storage/v1/object/public/${encodeURIComponent(
      bucket
    )}/${encodeURIComponent(uniqueName)}`;

    return {
      id: `med-${crypto.randomUUID().slice(0, 10)}`,
      file_name: uniqueName,
      file_url: publicUrl,
      storage_type: 'cloud',
      alt_text: (altText || baseName).slice(0, 200),
      file_size: file.size,
      mime_type: mime,
      uploaded_at: new Date().toISOString(),
    };
  }

  // Local Disk Storage (/public/uploads)
  ensureUploadDir();
  const targetPath = path.resolve(UPLOAD_DIR, uniqueName);
  if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
    throw new Error('Invalid upload target path.');
  }

  fs.writeFileSync(targetPath, file.buffer);

  const publicPrefix = (process.env.PUBLIC_BASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const fileUrl = publicPrefix
    ? `${publicPrefix}/uploads/${uniqueName}`
    : `/uploads/${uniqueName}`;

  return {
    id: `med-${crypto.randomUUID().slice(0, 10)}`,
    file_name: uniqueName,
    file_url: fileUrl,
    storage_type: 'local',
    alt_text: (altText || baseName).slice(0, 200),
    file_size: file.size,
    mime_type: mime,
    uploaded_at: new Date().toISOString(),
  };
}

export function deleteLocalUploadIfOwned(fileUrl: string): void {
  const trimmed = (fileUrl || '').trim();
  const marker = '/uploads/';
  const idx = trimmed.indexOf(marker);
  if (idx === -1) return;
  const filename = trimmed.slice(idx + marker.length).split('?')[0];
  if (!filename || filename.includes('/') || filename.includes('\\')) return;
  const targetPath = path.resolve(UPLOAD_DIR, filename);
  if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) return;
  if (fs.existsSync(targetPath)) {
    fs.unlinkSync(targetPath);
  }
}
