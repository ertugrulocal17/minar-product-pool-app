// src/modules/excel/container.js
import { Router } from "express";
import multer from "multer";
import ExcelJS from "exceljs";
import prisma from "../../config/db.js";
import { authMiddleware, roleMiddleware } from "../../middleware/auth.js";

const r = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
});

const toDec = v => {
  if (v === undefined || v === null) return NaN;
  // Prisma Decimal ise .toString() düzgün döner
  const s =
    typeof v === "object" && typeof v.toString === "function"
      ? v.toString()
      : String(v);
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
};

// 🔧 CBM/DESI/Weight hesaplayan fonksiyonu güncelle
function calcPerUnitFromPackages(packages) {
  // units: cm (en * boy * yükseklik), kilo: kg
  if (!packages || packages.length === 0) {
    return { cbmPerUnit: 0, desiPerUnit: 0, weightPerUnit: 0 };
  }
  let cm3Sum = 0;
  let kgSum = 0;
  for (const p of packages) {
    const en = toDec(p.en);
    const boy = toDec(p.boy);
    const yuk = toDec(p.yukseklik);
    const kilo = toDec(p.kilo);
    if (Number.isFinite(en) && Number.isFinite(boy) && Number.isFinite(yuk)) {
      cm3Sum += en * boy * yuk; // cm³
    }
    if (Number.isFinite(kilo)) kgSum += kilo; // kg
  }
  const cbmPerUnit = cm3Sum / 1_000_000; // cm³ → m³
  const desiPerUnit = cm3Sum / 3000; // desi formülü (kg eşdeğer)
  const weightPerUnit = kgSum; // kg
  return { cbmPerUnit, desiPerUnit, weightPerUnit };
}
// -------------------------------------------------
// GET /excel/container/template  → Şablon indir
// -------------------------------------------------
r.get(
  "/template",
  authMiddleware,
  roleMiddleware(["PLANLAMA", "ARGE", "PAKETLEME", "ADMIN"]),
  async (req, res) => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Konteyner");

    ws.columns = [
      { header: "stokKodu*", key: "stokKodu", width: 24 },
      { header: "adet*", key: "adet", width: 10 },
    ];

    // Örnek satır (opsiyonel)
    ws.addRow({ stokKodu: "STK-0001", adet: 1 });

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=container-template.xlsx"
    );
    await wb.xlsx.write(res);
    res.end();
  }
);

// -------------------------------------------------
// POST /excel/container/preview  → Excel’i oku & JSON dön
// (form-data: file)
// -------------------------------------------------
r.post(
  "/preview",
  authMiddleware,
  roleMiddleware(["PLANLAMA", "ARGE", "PAKETLEME", "ADMIN"]),
  upload.single("file"),
  async (req, res) => {
    try {
      if (!req.file?.buffer) {
        return res
          .status(400)
          .json({ error: "Dosya gerekli (form-data key: file)" });
      }

      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(req.file.buffer);
      const ws = wb.worksheets[0];
      if (!ws) return res.status(400).json({ error: "Sayfa bulunamadı" });

      // Başlıklar
      const headerRow = ws.getRow(1);
      const headers = [];
      for (let c = 1; c <= headerRow.cellCount; c++) {
        headers.push(toStr(headerRow.getCell(c).value));
      }
      const stokIdx =
        headers.indexOf("stokKodu") !== -1
          ? headers.indexOf("stokKodu")
          : headers.indexOf("stokKodu*");
      const adetIdx =
        headers.indexOf("adet") !== -1
          ? headers.indexOf("adet")
          : headers.indexOf("adet*");
      if (stokIdx === -1 || adetIdx === -1) {
        return res
          .status(400)
          .json({ error: "Başlıklar eksik: stokKodu ve adet gerekli" });
      }

      // Satırları oku → { stokKodu, adet }
      const rows = [];
      for (let r = 2; r <= ws.rowCount; r++) {
        const row = ws.getRow(r);
        const stokKodu = toStr(row.getCell(stokIdx + 1).value);
        const adetRaw = row.getCell(adetIdx + 1).value;
        const adet = toNum(adetRaw);
        if (!stokKodu) continue; // boş satır
        if (!Number.isFinite(adet) || adet <= 0) continue; // adet > 0 olmalı
        rows.push({ stokKodu, adet });
      }

      // Aynı stokKodu birden çok satırda gelirse topla
      const merged = new Map();
      for (const rItem of rows) {
        const prev = merged.get(rItem.stokKodu) || 0;
        merged.set(rItem.stokKodu, prev + rItem.adet);
      }

      // DB'den ürün + paketler
      const stokList = [...merged.keys()];
      const products = await prisma.product.findMany({
        where: { stokKodu: { in: stokList } },
        include: {
          packages: { orderBy: { siraNo: "asc" } },
        },
      });

      // Hızlı erişim
      const pMap = new Map(products.map(p => [p.stokKodu, p]));

      // Çıkış listesi
      const items = stokList.map(stok => {
        const adet = merged.get(stok);
        const p = pMap.get(stok);
        if (!p) {
          return {
            stokKodu: stok,
            urunAdi: "(Ürün bulunamadı)",
            adet,
            cbmPerUnit: 0,
            desiPerUnit: 0,
            weightPerUnit: 0,
            cbmTotal: 0,
            desiTotal: 0,
            weightTotal: 0,
            notFound: true,
          };
        }
        const { cbmPerUnit, desiPerUnit, weightPerUnit } =
          calcPerUnitFromPackages(p.packages);
        return {
          stokKodu: p.stokKodu,
          urunAdi: p.urunAdi,
          adet,
          cbmPerUnit,
          desiPerUnit,
          weightPerUnit,
          cbmTotal: cbmPerUnit * adet,
          desiTotal: desiPerUnit * adet,
          weightTotal: weightPerUnit * adet,
        };
      });

      // Toplamlar
      const totals = items.reduce(
        (acc, it) => {
          acc.cbm += it.cbmTotal;
          acc.desi += it.desiTotal;
          acc.weight += it.weightTotal;
          return acc;
        },
        { cbm: 0, desi: 0, weight: 0 }
      );

      return res.json({ items, totals });
    } catch (err) {
      console.error("container preview error:", err);
      return res
        .status(500)
        .json({ error: "Önizleme hesap hatası", detail: err?.message });
    }
  }
);

r.post(
  "/export",
  authMiddleware,
  roleMiddleware(["PLANLAMA", "ARGE", "PAKETLEME", "ADMIN"]),
  async (req, res) => {
    try {
      const input = Array.isArray(req.body?.items) ? req.body.items : [];
      if (input.length === 0) {
        return res.status(400).json({ error: "items boş olamaz" });
      }

      // Aynı stokları birleştir (adetleri topla)
      const merged = new Map();
      for (const it of input) {
        const stok = toStr(it.stokKodu);
        const adet = toNum(it.adet);
        if (!stok || !Number.isFinite(adet) || adet <= 0) continue;
        merged.set(stok, (merged.get(stok) ?? 0) + adet);
      }
      const stoks = [...merged.keys()];
      if (stoks.length === 0) {
        return res.status(400).json({ error: "Geçerli satır bulunamadı" });
      }

      // DB’den ürün + paketler
      const products = await prisma.product.findMany({
        where: { stokKodu: { in: stoks } },
        include: { packages: { orderBy: { siraNo: "asc" } } },
      });
      const pMap = new Map(products.map(p => [p.stokKodu, p]));

      // Satırları hazırla
      const rows = stoks.map(stok => {
        const adet = merged.get(stok);
        const p = pMap.get(stok);
        if (!p) {
          return {
            stokKodu: stok,
            urunAdi: "(Ürün bulunamadı)",
            adet,
            cbmPerUnit: 0,
            desiPerUnit: 0,
            weightPerUnit: 0,
            cbmTotal: 0,
            desiTotal: 0,
            weightTotal: 0,
            notFound: true,
          };
        }
        const { cbmPerUnit, desiPerUnit, weightPerUnit } =
          calcPerUnitFromPackages(p.packages);
        return {
          stokKodu: p.stokKodu,
          urunAdi: p.urunAdi,
          adet,
          cbmPerUnit,
          desiPerUnit,
          weightPerUnit,
          cbmTotal: cbmPerUnit * adet,
          desiTotal: desiPerUnit * adet,
          weightTotal: weightPerUnit * adet,
        };
      });

      // Özet
      const summary = buildContainerSummary(rows);

      // Excel oluştur
      const wb = new ExcelJS.Workbook();

      // Sayfa 1: Kalemler
      const ws1 = wb.addWorksheet("Kalemler");
      ws1.columns = [
        { header: "Stok Kodu", key: "stokKodu", width: 24 },
        { header: "Ürün Adı", key: "urunAdi", width: 40 },
        { header: "Adet", key: "adet", width: 10 },
        { header: "CBM / Ürün", key: "cbmPerUnit", width: 14 },
        { header: "DESİ / Ürün", key: "desiPerUnit", width: 14 },
        { header: "Ağırlık / Ürün (kg)", key: "weightPerUnit", width: 20 },
        { header: "Toplam CBM", key: "cbmTotal", width: 14 },
        { header: "Toplam DESİ", key: "desiTotal", width: 14 },
        { header: "Toplam Ağırlık (kg)", key: "weightTotal", width: 20 },
      ];
      rows.forEach(rw => {
        ws1.addRow({
          stokKodu: rw.stokKodu,
          urunAdi: rw.urunAdi,
          adet: rw.adet,
          cbmPerUnit: rw.cbmPerUnit,
          desiPerUnit: rw.desiPerUnit,
          weightPerUnit: rw.weightPerUnit,
          cbmTotal: rw.cbmTotal,
          desiTotal: rw.desiTotal,
          weightTotal: rw.weightTotal,
        });
      });

      // Sayfa 2: Ozet
      const ws2 = wb.addWorksheet("Ozet");
      ws2.addRow(["Toplam CBM", summary.totals.cbm]);
      ws2.addRow(["Toplam DESİ", summary.totals.desi]);
      ws2.addRow(["Toplam Ağırlık (kg)", summary.totals.weight]);
      ws2.addRow([]);
      ws2.addRow([
        "Konteyner",
        "CBM Kapasitesi",
        "Gerekli Adet",
        "Son Konteyner Doluluk %",
      ]);
      summary.suggestions.forEach(s => {
        ws2.addRow([s.name, s.cbm, s.need, Math.round(s.utilization * 100)]);
      });

      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );
      res.setHeader(
        "Content-Disposition",
        "attachment; filename=konteyner-hesap.xlsx"
      );
      await wb.xlsx.write(res);
      res.end();
    } catch (err) {
      console.error("container export error:", err);
      return res
        .status(500)
        .json({ error: "Excel export hatası", detail: err?.message });
    }
  }
);

export default r;
