import { Router, type IRouter } from "express";
import multer from "multer";
import path from "path";
import { mkdirSync } from "fs";
import { randomUUID } from "crypto";

const router: IRouter = Router();

// Uploads directory: next to the built index.mjs in production,
// or relative to cwd in development.
const UPLOADS_DIR = process.env.UPLOADS_DIR
  || path.join(__dirname, "uploads");

// Make sure the directory exists on startup
mkdirSync(UPLOADS_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB
  fileFilter: (_req, file, cb) => {
    const allowed = [".pdf", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".docx", ".doc", ".xlsx"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error(`Недопустимый тип файла: ${ext}. Разрешены: PDF, PNG, JPG, DOCX, XLSX`));
    }
  },
});

router.post("/uploads", upload.single("file"), (req, res): void => {
  if (!req.file) {
    res.status(400).json({ error: "Файл не получен" });
    return;
  }

  const fileUrl = `/uploads/${req.file.filename}`;
  res.status(201).json({
    fileUrl,
    fileName: req.file.originalname,
    size: req.file.size,
    mimeType: req.file.mimetype,
  });
});

export { UPLOADS_DIR };
export default router;
