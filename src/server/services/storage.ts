import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const UPLOAD_BASE = path.resolve(process.cwd(), process.env.STORAGE_LOCAL_PATH || 'uploads');
if (!fs.existsSync(UPLOAD_BASE)) {
  fs.mkdirSync(UPLOAD_BASE, {recursive: true});
}

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.jpg', '.jpeg', '.png']);
const ALLOWED_MIMES = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

function checkMagicBytes(buffer: Buffer, ext: string): boolean {
  if (buffer.length < 4) return false;
  if (ext === '.pdf') {
    return buffer.subarray(0, 4).toString('ascii') === '%PDF';
  }
  if (ext === '.png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (ext === '.jpg' || ext === '.jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  return false;
}

export interface StoredFileMeta {
  fileKey: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

export class LocalStorageService {
  async antivirusScanStub(buffer: Buffer): Promise<boolean> {
    // Stub check for EICAR test signature; ready to swap with ClamAV in production
    const signature = 'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*';
    return !buffer.toString('latin1').includes(signature);
  }

  async saveDocument(file: {
    originalname: string;
    mimetype: string;
    buffer: Buffer;
    size: number;
  }): Promise<StoredFileMeta> {
    if (file.size > MAX_FILE_SIZE_BYTES || file.buffer.length > MAX_FILE_SIZE_BYTES) {
      throw new Error('Файл превышает лимит 5 МБ');
    }
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIMES.has(file.mimetype)) {
      throw new Error('Допустимы только файлы PDF, JPG и PNG');
    }
    if (!checkMagicBytes(file.buffer, ext)) {
      throw new Error('Содержимое файла не соответствует заявленному формату');
    }
    const clean = await this.antivirusScanStub(file.buffer);
    if (!clean) {
      throw new Error('Файл отклонён проверкой безопасности');
    }

    const fileKey = `${crypto.randomUUID()}${ext}`;
    const targetPath = this.resolveSafePath(fileKey);
    fs.writeFileSync(targetPath, file.buffer);

    return {
      fileKey,
      originalName: path.basename(file.originalname).slice(0, 180),
      mimeType: file.mimetype,
      sizeBytes: file.buffer.length,
    };
  }

  resolveSafePath(fileKey: string): string {
    const cleanName = path.basename(fileKey);
    const resolved = path.resolve(UPLOAD_BASE, cleanName);
    if (!resolved.startsWith(UPLOAD_BASE + path.sep)) {
      throw new Error('Недопустимый путь к файлу');
    }
    return resolved;
  }

  readDocument(fileKey: string): Buffer {
    const safePath = this.resolveSafePath(fileKey);
    if (!fs.existsSync(safePath)) {
      throw new Error('Файл не найден');
    }
    return fs.readFileSync(safePath);
  }
}

export const storageService = new LocalStorageService();
