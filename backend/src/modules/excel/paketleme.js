import { Router } from "express";
import multer from "multer";
import ExcelJS from "exceljs";
import prisma from "../../config/db.js";
import { authMiddleware, roleMiddleware } from "../../middleware/auth.js";

const r = Router();
const upload = multer({ storage: multer.memoryStorage() });
const MAX_PACKAGES = 50;

const toStr = (v) => {
  if (v == null) return "";
  // ExcelJS bazı hücreleri object döndürür (FormulaValue, RichText, Hyperlink vs.)
  if (typeof v === "object") {
    if (typeof v.text === "string") return v.text.trim(); // { text: "..." }
    if (Array.isArray(v.richText)) {
      return v.richText
        .map((t) => t?.text ?? "")
        .join("")
        .trim(); // { richText: [...] }
    }
    if (typeof v.result !== "undefined") return String(v.result).trim(); // { result: ... }
    if (typeof v.hyperlink === "string")
      return (v.text ?? v.hyperlink).toString().trim();
    return String(v).trim();
  }
  return String(v).trim();
};

const toNum = (v) => {
  const s = toStr(v);
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};

// Hücre okurken kullan (index 1-based!)
const cellVal = (row, idx) => toStr(row.getCell(idx)?.value);
// GET /excel/paketleme/export?q=&onlyAwaiting=true
// (ARGEDEN gelen ve paketlemeyi bekleyenler varsayılan; parametre ile kapatılabilir)

r.get(
  "/export",
  authMiddleware,
  roleMiddleware(["PAKETLEME", "ADMIN"]),
  async (req, res) => {
    const q = toStr(req.query.q);
    const onlyAwaiting =
      (req.query.onlyAwaiting ?? "true").toString().toLowerCase() !== "false";

    const where = {};
    if (onlyAwaiting) where.status = "AWAITING_PACKAGING";
    if (q) {
      where.OR = [
        { stokKodu: { contains: q } },
        { urunAdi: { contains: q } },
        { marka: { contains: q } },
        { ean: { contains: q } },
      ];
    }

    const products = await prisma.product.findMany({
      where,
      include: { packages: { orderBy: { siraNo: "asc" } } },
      orderBy: { id: "desc" },
      take: 2000,
    });

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Paketleme");

    // başlıklar
    const columns = [
      { header: "stokKodu*", key: "stokKodu", width: 20 },
      { header: "paketSayisi*", key: "paketSayisi", width: 14 },
    ];
    for (let i = 1; i <= MAX_PACKAGES; i++) {
      columns.push({ header: `p${i}_en`, key: `p${i}_en`, width: 10 });
      columns.push({ header: `p${i}_boy`, key: `p${i}_boy`, width: 10 });
      columns.push({
        header: `p${i}_yukseklik`,
        key: `p${i}_yukseklik`,
        width: 12,
      });
      columns.push({ header: `p${i}_kilo`, key: `p${i}_kilo`, width: 10 });
    }
    ws.columns = columns;

    // satırlar
    for (const p of products) {
      const row = {
        stokKodu: p.stokKodu,
        paketSayisi: p.packages.length || "",
      };
      for (const pkg of p.packages) {
        row[`p${pkg.siraNo}_en`] = pkg.en ?? "";
        row[`p${pkg.siraNo}_boy`] = pkg.boy ?? "";
        row[`p${pkg.siraNo}_yukseklik`] = pkg.yukseklik ?? "";
        row[`p${pkg.siraNo}_kilo`] = pkg.kilo ?? "";
      }
      ws.addRow(row);
    }

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="paketleme-export.xlsx"'
    );
    await wb.xlsx.write(res);
    res.end();
  }
);

// ───────────────────────────────────────────
// POST /excel/paketleme/upload?autoPublish=true|false
// (form-data: file) — paketleri replace eder; autoPublish=true ise READY_FOR_PUBLISH yapar
r.post(
  "/upload",
  authMiddleware,
  roleMiddleware(["PAKETLEME", "ADMIN"]),
  upload.single("file"),
  async (req, res) => {
    try {
      if (!req.file?.buffer) {
        return res
          .status(400)
          .json({ error: "Dosya gerekli (form-data key: file)" });
      }

      const autoPublish =
        (req.query.autoPublish ?? "false").toString().toLowerCase() === "true";

      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(req.file.buffer);
      const ws = wb.worksheets[0];
      if (!ws) return res.status(400).json({ error: "Sayfa bulunamadı" });

      const errors = [];
      let success = 0;

      // header sabit: 1: stokKodu*, 2: paketSayisi*, sonra dörtlemeler
      for (let rIdx = 2; rIdx <= ws.rowCount; rIdx++) {
        const row = ws.getRow(rIdx);
        const stokKodu = toStr(row.getCell(1).value);
        const paketSayisi = toNum(row.getCell(2).value) ?? 0;

        if (!stokKodu || paketSayisi <= 0) {
          errors.push({ row: rIdx, error: "stokKodu ve paketSayisi zorunlu" });
          continue;
        }

        const product = await prisma.product.findUnique({
          where: { stokKodu },
        });
        if (!product) {
          errors.push({ row: rIdx, error: `Ürün bulunamadı: ${stokKodu}` });
          continue;
        }

        // paketleri topla
        const packData = [];
        for (let i = 1; i <= Math.min(paketSayisi, MAX_PACKAGES); i++) {
          // 2. kolondan sonra her paket 4 kolon: en,boy,yükseklik,kilo
          const base = 2 + (i - 1) * 4;
          const en = toNum(row.getCell(base + 1).value);
          const boy = toNum(row.getCell(base + 2).value);
          const yuk = toNum(row.getCell(base + 3).value);
          const kilo = toNum(row.getCell(base + 4).value);

          if (en == null || boy == null || yuk == null || kilo == null) {
            errors.push({ row: rIdx, error: `P${i} için eksik/hatalı değer` });
            continue;
          }
          packData.push({
            productId: product.id,
            siraNo: i,
            en,
            boy,
            yukseklik: yuk,
            kilo,
          });
        }

        // replace mantığı
        await prisma.$transaction(async (tx) => {
          await tx.package.deleteMany({ where: { productId: product.id } });
          if (packData.length) {
            await tx.package.createMany({ data: packData });
          }
          if (autoPublish) {
            await tx.product.update({
              where: { id: product.id },
              data: { status: "READY_FOR_PUBLISH" },
            });
          }
        });

        success++;
      }

      return res.json({ success, errors });
    } catch (e) {
      console.error("PAKETLEME upload error:", e);
      return res
        .status(500)
        .json({ error: "Excel yükleme hatası", detail: e?.message });
    }
  }
);

export default r;
