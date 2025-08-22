import { Router } from "express";
import bcrypt from "bcrypt";
import prisma from "../../config/db.js";
import { signJwt } from "../../shared/jwt.js";
import { authMiddleware } from "../../middleware/auth.js";

const r = Router();
// Register (ADMIN ve test için açık tutuyoruz; prod'da kısıtla)
r.post("/register", async (req, res) => {
  try {
    const { name, email, password, roleName = "READONLY" } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ error: "Eksik alan" });

    const exist = await prisma.user.findUnique({ where: { email } });
    if (exist) return res.status(409).json({ error: "Bu email kayıtlı" });

    const role = await prisma.role.findUnique({ where: { name: roleName } });
    if (!role) return res.status(400).json({ error: "Geçersiz rol" });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, passwordHash, roleId: role.id },
    });
    return res.json({ id: user.id, email: user.email });
  } catch (e) {
    return res.status(500).json({ error: "Register hata" });
  }
});

r.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: "Eksik alan" });

    const user = await prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });
    if (!user) return res.status(401).json({ error: "Geçersiz bilgiler" });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: "Geçersiz bilgiler" });

    const token = signJwt({ id: user.id, role: user.role?.name });
    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role?.name,
      },
    });
  } catch (e) {
    return res.status(500).json({ error: "Login hata" });
  }
});
r.get("/me", authMiddleware, (req, res) => {
  // authMiddleware set ediyor: req.user = { id, role, email, name }
  res.json(req.user);
});

export default r;
