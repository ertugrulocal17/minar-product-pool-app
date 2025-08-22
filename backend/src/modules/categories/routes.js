import { Router } from "express";
import prisma from "../../config/db.js";
import { authMiddleware, roleMiddleware } from "../../middleware/auth.js";

const r = Router();

// Liste (herkese açık: login gerekli)
r.get("/", authMiddleware, async (req, res) => {
  const onlyParents =
    (req.query.onlyParents ?? "false").toString().toLowerCase() === "true";

  const where = onlyParents ? { parentId: null } : {};
  const cats = await prisma.category.findMany({
    where,
    orderBy: [{ parentId: "asc" }, { name: "asc" }],
    select: { id: true, name: true, parentId: true },
  });
  res.json(cats);
});

// GET /categories/:id/subs  (zaten sizde vardı)
r.get("/:id/subs", authMiddleware, async (req, res) => {
  const parentId = Number(req.params.id);
  const subs = await prisma.category.findMany({
    where: { parentId },
    orderBy: { name: "asc" },
    select: { id: true, name: true, parentId: true },
  });
  res.json(subs);
});

// Oluştur (ADMIN)
r.post("/", authMiddleware, roleMiddleware(["ADMIN"]), async (req, res) => {
  const { name, parentId } = req.body;
  if (!name) return res.status(400).json({ error: "name gerekli" });
  const c = await prisma.category.create({
    data: { name, parentId: parentId ?? null },
  });
  res.json(c);
});

// Field ekle (ADMIN)
r.post(
  "/:id/fields",
  authMiddleware,
  roleMiddleware(["ADMIN"]),
  async (req, res) => {
    const { id } = req.params;
    const { key, label, fieldType, enumOptions, isRequired = false } = req.body;
    if (!key || !label || !fieldType)
      return res.status(400).json({ error: "Eksik alan" });
    const f = await prisma.categoryField.create({
      data: {
        categoryId: Number(id),
        key,
        label,
        fieldType,
        enumOptions: enumOptions ?? null,
        isRequired,
      },
    });
    res.json(f);
  }
);

export default r;
