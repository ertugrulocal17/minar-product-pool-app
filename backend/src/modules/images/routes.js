import { Router } from "express";
import multer from "multer";
import fs from "fs/promises";
import path, { dirname, join } from "path";
import prisma from "../../config/db.js";
import { authMiddleware, roleMiddleware } from "../../middleware/auth.js";
import { fileURLToPath } from "url";

const r = Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export const uploadDir = join(__dirname, "..", "..", "uploads");

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/\s+/g, "_");
    cb(null, `${Date.now()}_${safe}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const mt = (file.mimetype || "").toLowerCase();
    if (mt === "application/octet-stream" || mt.startsWith("image/"))
      return cb(null, true);
    cb(new Error("Desteklenmeyen dosya türü"));
  },
});

// LIST
r.get("/:id/images", authMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  const images = await prisma.productImage.findMany({
    where: { productId: id },
    orderBy: { id: "asc" },
  });
  res.json(images);
});

// UPLOAD
r.post(
  "/:id/images",
  authMiddleware,
  roleMiddleware(["ARGE", "ADMIN"]),
  upload.array("images", 12),
  async (req, res) => {
    const productId = Number(req.params.id);
    const files = req.files || [];
    if (!files.length)
      return res.status(400).json({ error: "Dosya bulunamadı" });

    // URL her zaman /uploads/... (statik mount ile eş)
    await prisma.productImage.createMany({
      data: files.map((f) => ({ productId, url: `/uploads/${f.filename}` })),
    });

    const items = await prisma.productImage.findMany({
      where: { productId },
      orderBy: { id: "asc" },
    });
    res.json({ ok: true, items });
  }
);

// DELETE
r.delete(
  "/images/:imageId",
  authMiddleware,
  roleMiddleware(["ARGE", "ADMIN"]),
  async (req, res) => {
    const imageId = Number(req.params.imageId);
    const img = await prisma.productImage.findUnique({
      where: { id: imageId },
    });
    if (!img) return res.status(404).json({ error: "Görsel bulunamadı" });

    // Fiziksel dosyayı sil
    const fsPath = join(uploadDir, img.url.split("/").pop());
    try {
      fs.unlinkSync(fsPath);
    } catch (_) {}

    await prisma.productImage.delete({ where: { id: imageId } });
    res.json({ ok: true });
  }
);

export default r;
