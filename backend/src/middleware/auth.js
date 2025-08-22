import { verifyJwt } from "../shared/jwt.js";
import prisma from "../config/db.js";

export async function authMiddleware(req, res, next) {
  try {
    const auth = req.headers.authorization || "";
    if (!auth.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Yetkisiz: token yok" });
    }
    const token = auth.split(" ")[1];
    const decoded = verifyJwt(token);

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      include: { role: true },
    });
    if (!user || !user.isActive) {
      return res.status(401).json({ error: "Kullanici yok veya aktif degil" });
    }
    req.user = {
      id: user.id,
      role: user.role?.name,
      email: user.email,
      name: user.name,
    };
    next();
  } catch (err) {
    return res.status(401).json({ error: "Yetkisiz: token geçersiz" });
  }
}
export function roleMiddleware(roles = []) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: "Yetkisiz" });
    if (
      roles.length &&
      !roles.includes(req.user.role) &&
      req.user.role !== "ADMIN"
    ) {
      return res.status(403).json({ error: "Erişim reddedildi" });
    }
    next();
  };
}
