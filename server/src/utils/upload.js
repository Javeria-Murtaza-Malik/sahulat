import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';

export const UPLOAD_DIR = path.resolve('uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png' };

export const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    // Random server-chosen name: user-supplied filenames are never used on disk.
    filename: (_req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + ALLOWED[file.mimetype]),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 3 },
  fileFilter: (_req, file, cb) =>
    ALLOWED[file.mimetype] ? cb(null, true) : cb(new Error('Only PDF, JPG or PNG files are allowed')),
});

const useCloud = () => Boolean(process.env.CLOUDINARY_URL);

export async function storeDocuments(files = []) {
  const out = [];
  for (const f of files) {
    if (useCloud()) {
      const res = await cloudinary.uploader.upload(f.path, { folder: 'sahulat/providers', resource_type: 'auto' });
      fs.unlink(f.path, () => {});
      out.push({ url: res.secure_url, originalName: f.originalname, storage: 'cloudinary', key: res.public_id });
    } else {
      out.push({ url: `/api/providers/files/${f.filename}`, originalName: f.originalname, storage: 'local', key: f.filename });
    }
  }
  return out;
}
