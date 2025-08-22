// // src/modules/excel/planlama.js
// import { Router } from "express";
// import ExcelJS from "exceljs";
// import prisma from "../../config/db.js";
// import { authMiddleware, roleMiddleware } from "../../middleware/auth.js";

// const r = Router();

// // --- ŞABLON İNDİR ---
// r.get(
//   "/template",
//   authMiddleware,
//   roleMiddleware(["PLANLAMA"]),
//   async (req, res) => {
//     const wb = new ExcelJS.Workbook();
//     const ws = wb.addWorksheet("Planlama");

//     ws.columns = [
//       { header: "stokKodu*", key: "stokKodu", width: 20 },
//       { header: "variantKodu", key: "variantKodu", width: 15 },
//       { header: "pazar", key: "pazar", width: 12 }, // YURTICI | YURTDISI
//       { header: "urunAdi*", key: "urunAdi", width: 30 },
//       { header: "ean", key: "ean", width: 20 },
//       { header: "marka", key: "marka", width: 20 },
//       {
//         header: "anaKategoriId* (ID veya Ad)",
//         key: "anaKategoriId",
//         width: 22,
//       },
//       { header: "altKategoriId", key: "altKategoriId", width: 15 },
//       { header: "aciklama", key: "aciklama", width: 30 },
//       { header: "olcu", key: "olcu", width: 15 },
//       { header: "aktifMi (true/false)", key: "aktifMi", width: 18 },
//     ];

//     res.setHeader(
//       "Content-Type",
//       "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
//     );
//     res.setHeader(
//       "Content-Disposition",
//       "attachment; filename=planlama-template.xlsx"
//     );
//     await wb.xlsx.write(res);
//     res.end();
//   }
// );

// // --- MEVCUT VERİYİ EXCEL’E AKTAR ---
// r.get(
//   "/export",
//   authMiddleware,
//   roleMiddleware(["PLANLAMA"]),
//   async (req, res) => {
//     const products = await prisma.product.findMany({
//       orderBy: { id: "desc" },
//       take: 1000,
//     });

//     const wb = new ExcelJS.Workbook();
//     const ws = wb.addWorksheet("Planlama");
//     ws.columns = [
//       { header: "stokKodu*", key: "stokKodu", width: 20 },
//       { header: "variantKodu", key: "variantKodu", width: 15 },
//       { header: "pazar", key: "pazar", width: 12 },
//       { header: "urunAdi*", key: "urunAdi", width: 30 },
//       { header: "ean", key: "ean", width: 20 },
//       { header: "marka", key: "marka", width: 20 },
//       {
//         header: "anaKategoriId* (ID veya Ad)",
//         key: "anaKategoriId",
//         width: 22,
//       },
//       { header: "altKategoriId", key: "altKategoriId", width: 15 },
//       { header: "aciklama", key: "aciklama", width: 30 },
//       { header: "olcu", key: "olcu", width: 15 },
//       { header: "aktifMi (true/false)", key: "aktifMi", width: 18 },
//     ];

//     products.forEach((p) => {
//       ws.addRow({
//         stokKodu: p.stokKodu,
//         variantKodu: p.variantKodu ?? "",
//         pazar: p.pazar ?? "YURTICI",
//         urunAdi: p.urunAdi,
//         ean: p.ean ?? "",
//         marka: p.marka ?? "",
//         anaKategoriId: p.anaKategoriId,
//         altKategoriId: p.altKategoriId ?? "",
//         aciklama: p.aciklama ?? "",
//         olcu: p.olcu ?? "",
//         aktifMi: p.aktifMi ? "true" : "false",
//       });
//     });

//     res.setHeader(
//       "Content-Type",
//       "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
//     );
//     res.setHeader(
//       "Content-Disposition",
//       "attachment; filename=planlama-export.xlsx"
//     );
//     await wb.xlsx.write(res);
//     res.end();
//   }
// );

// // --- EXCEL İLE YÜKLE ---
// r.post(
//   "/upload",
//   authMiddleware,
//   roleMiddleware(["PLANLAMA"]),
//   async (req, res) => {
//     try {
//       if (!req.files || !req.files.file) {
//         return res
//           .status(400)
//           .json({ error: "Dosya gerekli (form-data key: file)" });
//       }

//       const buffer = req.files.file.data;
//       const wb = new ExcelJS.Workbook();
//       await wb.xlsx.load(buffer);
//       const ws = wb.worksheets[0];
//       const errors = [];
//       let successCount = 0;

//       // ---- yardımcılar ----
//       const toStr = (v) => {
//         if (v === undefined || v === null) return "";
//         if (typeof v === "object" && v.text) return String(v.text).trim();
//         return String(v).trim();
//       };
//       const toNumOrNull = (v) => {
//         if (v === undefined || v === null || toStr(v) === "") return null;
//         const n = Number(toStr(v));
//         return Number.isFinite(n) ? n : null;
//       };
//       const toBool = (v) => {
//         if (typeof v === "boolean") return v;
//         if (typeof v === "number") return v !== 0;
//         const s = toStr(v).toLowerCase();
//         if (s === "true" || s === "1" || s === "evet" || s === "yes")
//           return true;
//         if (s === "false" || s === "0" || s === "hayir" || s === "no")
//           return false;
//         return false;
//       };
//       const resolveCategoryId = async (raw) => {
//         // ID verildiyse: 7. kolonda sayı gibi görünür
//         const asNum = toNumOrNull(raw);
//         if (asNum !== null) return asNum;
//         // Ad verildiyse: isme göre bul
//         const name = toStr(raw);
//         if (!name) return null;
//         const cat = await prisma.category.findUnique({ where: { name } });
//         return cat ? cat.id : null;
//       };

//       // Başlık 1. satır, veriler 2’den başlar
//       for (let i = 2; i <= ws.rowCount; i++) {
//         const row = ws.getRow(i);

//         // Sabit kolon index’lerine göre oku (boş olsa da index kaymaz)
//         const stokKoduCell = row.getCell(1).value;
//         const variantKoduCell = row.getCell(2).value;
//         const pazarCell = row.getCell(3).value;
//         const urunAdiCell = row.getCell(4).value;
//         const eanCell = row.getCell(5).value;
//         const markaCell = row.getCell(6).value;
//         const anaKategoriCell = row.getCell(7).value; // ID veya Ad
//         const altKategoriCell = row.getCell(8).value;
//         const aciklamaCell = row.getCell(9).value;
//         const olcuCell = row.getCell(10).value;
//         const aktifMiCell = row.getCell(11).value;

//         const stokKodu = toStr(stokKoduCell);
//         const urunAdi = toStr(urunAdiCell);
//         const pazar = toStr(pazarCell) || "YURTICI";
//         const ean = toStr(eanCell) || null;
//         const marka = toStr(markaCell) || null;
//         const altKatId = toNumOrNull(altKategoriCell);
//         const aciklama = toStr(aciklamaCell) || null;
//         const olcu = toStr(olcuCell) || null;
//         const aktifMi = toBool(aktifMiCell);
//         const variantKodu = toStr(variantKoduCell) || null;

//         // Kategori çöz
//         const anaKatId = await resolveCategoryId(anaKategoriCell);

//         // DEBUG: her satırı özetle logla (gerekirse kapat)
//         console.log("Upload Row", i, {
//           stokKodu,
//           urunAdi,
//           pazar,
//           ean,
//           marka,
//           anaKatId,
//           altKatId,
//           aktifMi,
//         });

//         // Validasyon
//         if (!stokKodu || !urunAdi || anaKatId === null) {
//           errors.push({
//             row: i,
//             error: "Zorunlu alan eksik veya kategori bulunamadı",
//           });
//           continue;
//         }

//         try {
//           await prisma.product.upsert({
//             where: { stokKodu },
//             update: {
//               variantKodu,
//               pazar,
//               urunAdi,
//               ean,
//               marka,
//               anaKategoriId: anaKatId,
//               altKategoriId: altKatId,
//               aciklama,
//               olcu,
//               aktifMi,
//             },
//             create: {
//               stokKodu,
//               variantKodu,
//               pazar,
//               urunAdi,
//               ean,
//               marka,
//               anaKategoriId: anaKatId,
//               altKategoriId: altKatId,
//               aciklama,
//               olcu,
//               aktifMi,
//             },
//           });
//           successCount++;
//         } catch (err) {
//           console.error("Upsert error row", i, err?.message);
//           errors.push({ row: i, error: err?.message || "Upsert hatası" });
//         }
//       }

//       return res.json({ success: successCount, errors });
//     } catch (err) {
//       console.error("Excel upload fatal:", err);
//       return res
//         .status(500)
//         .json({ error: "Excel yükleme hatası", detail: err?.message });
//     }
//   }
// );

// export default r;
// import { Router } from "express";
// import multer from "multer";
// import ExcelJS from "exceljs";
// import prisma from "../../config/db.js";
// import { authMiddleware, roleMiddleware } from "../../middleware/auth.js";

// const r = Router();

// // Multer memory storage
// const upload = multer({
//   storage: multer.memoryStorage(),
//   limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
// });

// // --- ŞABLON İNDİR ---
// r.get(
//   "/template",
//   authMiddleware,
//   roleMiddleware(["PLANLAMA"]),
//   async (req, res) => {
//     const wb = new ExcelJS.Workbook();
//     const ws = wb.addWorksheet("Planlama");

//     ws.columns = [
//       { header: "stokKodu*", key: "stokKodu", width: 20 },
//       { header: "variantKodu", key: "variantKodu", width: 15 },
//       { header: "pazar", key: "pazar", width: 12 },
//       { header: "urunAdi*", key: "urunAdi", width: 30 },
//       { header: "ean", key: "ean", width: 20 },
//       { header: "marka", key: "marka", width: 20 },
//       {
//         header: "anaKategoriId* (ID veya Ad)",
//         key: "anaKategoriId",
//         width: 22,
//       },
//       { header: "altKategoriId", key: "altKategoriId", width: 15 },
//       { header: "aktifMi (true/false)", key: "aktifMi", width: 18 },
//     ];

//     res.setHeader(
//       "Content-Type",
//       "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
//     );
//     res.setHeader(
//       "Content-Disposition",
//       "attachment; filename=planlama-template.xlsx"
//     );
//     await wb.xlsx.write(res);
//     res.end();
//   }
// );

// // --- MEVCUT VERİYİ EXCEL’E AKTAR ---
// r.get(
//   "/export",
//   authMiddleware,
//   roleMiddleware(["PLANLAMA"]),
//   async (req, res) => {
//     const products = await prisma.product.findMany({
//       orderBy: { id: "desc" },
//       take: 1000,
//     });

//     const wb = new ExcelJS.Workbook();
//     const ws = wb.addWorksheet("Planlama");
//     ws.columns = [
//       { header: "stokKodu*", key: "stokKodu", width: 20 },
//       { header: "variantKodu", key: "variantKodu", width: 15 },
//       { header: "pazar", key: "pazar", width: 12 },
//       { header: "urunAdi*", key: "urunAdi", width: 30 },
//       { header: "ean", key: "ean", width: 20 },
//       { header: "marka", key: "marka", width: 20 },
//       {
//         header: "anaKategoriId* (ID veya Ad)",
//         key: "anaKategoriId",
//         width: 22,
//       },
//       { header: "altKategoriId", key: "altKategoriId", width: 15 },
//       { header: "aktifMi (true/false)", key: "aktifMi", width: 18 },
//     ];

//     products.forEach(p => {
//       ws.addRow({
//         stokKodu: p.stokKodu,
//         variantKodu: p.variantKodu ?? "",
//         pazar: p.pazar ?? "YURTICI",
//         urunAdi: p.urunAdi,
//         ean: p.ean ?? "",
//         marka: p.marka ?? "",
//         anaKategoriId: p.anaKategoriId,
//         altKategoriId: p.altKategoriId ?? "",
//         aktifMi: p.aktifMi ? "true" : "false",
//       });
//     });

//     res.setHeader(
//       "Content-Type",
//       "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
//     );
//     res.setHeader(
//       "Content-Disposition",
//       "attachment; filename=planlama-export.xlsx"
//     );
//     await wb.xlsx.write(res);
//     res.end();
//   }
// );

// // --- EXCEL İLE YÜKLE ---
// r.post(
//   "/upload",
//   authMiddleware,
//   roleMiddleware(["PLANLAMA"]),
//   upload.single("file"), // multer kullanımı
//   async (req, res) => {
//     try {
//       if (!req.file?.buffer) {
//         return res
//           .status(400)
//           .json({ error: "Dosya gerekli (form-data key: file)" });
//       }

//       const wb = new ExcelJS.Workbook();
//       await wb.xlsx.load(req.file.buffer);
//       const ws = wb.worksheets[0];
//       const errors = [];
//       let successCount = 0;

//       const toStr = v => {
//         if (v === undefined || v === null) return "";
//         if (typeof v === "object" && v.text) return String(v.text).trim();
//         return String(v).trim();
//       };
//       const toNumOrNull = v => {
//         if (v === undefined || v === null || toStr(v) === "") return null;
//         const n = Number(toStr(v));
//         return Number.isFinite(n) ? n : null;
//       };
//       const toBool = v => {
//         if (typeof v === "boolean") return v;
//         if (typeof v === "number") return v !== 0;
//         const s = toStr(v).toLowerCase();
//         if (["true", "1", "evet", "yes"].includes(s)) return true;
//         if (["false", "0", "hayir", "no"].includes(s)) return false;
//         return false;
//       };
//       const resolveCategoryId = async raw => {
//         const asNum = toNumOrNull(raw);
//         if (asNum !== null) return asNum;
//         const name = toStr(raw);
//         if (!name) return null;
//         const cat = await prisma.category.findUnique({ where: { name } });
//         return cat ? cat.id : null;
//       };

//       for (let i = 2; i <= ws.rowCount; i++) {
//         const row = ws.getRow(i);

//         const stokKodu = toStr(row.getCell(1).value);
//         const variantKodu = toStr(row.getCell(2).value) || null;
//         const pazar = toStr(row.getCell(3).value) || "YURTICI";
//         const urunAdi = toStr(row.getCell(4).value);
//         const ean = toStr(row.getCell(5).value) || null;
//         const marka = toStr(row.getCell(6).value) || null;
//         const anaKatId = await resolveCategoryId(row.getCell(7).value);
//         const altKatId = toNumOrNull(row.getCell(8).value);
//         const aciklama = toStr(row.getCell(9).value) || null;
//         const olcu = toStr(row.getCell(10).value) || null;
//         const aktifMi = toBool(row.getCell(11).value);

//         if (!stokKodu || !urunAdi || anaKatId === null) {
//           errors.push({
//             row: i,
//             error: "Zorunlu alan eksik veya kategori bulunamadı",
//           });
//           continue;
//         }

//         try {
//           await prisma.product.upsert({
//             where: { stokKodu },
//             update: {
//               variantKodu,
//               pazar,
//               urunAdi,
//               ean,
//               marka,
//               anaKategoriId: anaKatId,
//               altKategoriId: altKatId,
//               aktifMi,
//             },
//             create: {
//               stokKodu,
//               variantKodu,
//               pazar,
//               urunAdi,
//               ean,
//               marka,
//               anaKategoriId: anaKatId,
//               altKategoriId: altKatId,
//               aktifMi,
//             },
//           });
//           successCount++;
//         } catch (err) {
//           errors.push({ row: i, error: err?.message || "Upsert hatası" });
//         }
//       }

//       res.json({ success: successCount, errors });
//     } catch (err) {
//       res
//         .status(500)
//         .json({ error: "Excel yükleme hatası", detail: err?.message });
//     }
//   }
// );

// export default r;

// src/modules/excel/planlama.js
import { Router } from "express";
import multer from "multer";
import ExcelJS from "exceljs";
import prisma from "../../config/db.js";
import { authMiddleware, roleMiddleware } from "../../middleware/auth.js";

const r = Router();

// Multer memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
});

// ---------- Helpers ----------
const toStr = v => {
  if (v === undefined || v === null) return "";
  if (typeof v === "object" && v.text) return String(v.text).trim();
  return String(v).trim();
};
const toNumOrNull = v => {
  if (v === undefined || v === null || toStr(v) === "") return null;
  const n = Number(toStr(v));
  return Number.isFinite(n) ? n : null;
};
const toBool = v => {
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v !== 0;
  const s = toStr(v).toLowerCase();
  if (["true", "1", "evet", "yes"].includes(s)) return true;
  if (["false", "0", "hayir", "no"].includes(s)) return false;
  return false;
};

// Ana kategori: ID veya Ad
const resolveParentCategoryId = async raw => {
  const asNum = toNumOrNull(raw);
  if (asNum !== null) return asNum;
  const name = toStr(raw);
  if (!name) return null;
  const cat = await prisma.category.findUnique({ where: { name } });
  return cat ? cat.id : null;
};

// Alt kategori: ID veya Ad (ve parent kontrolü)
const resolveChildCategoryId = async (raw, parentId) => {
  if (!parentId) return null;

  const asNum = toNumOrNull(raw);
  if (asNum !== null) {
    const ok = await prisma.category.findFirst({
      where: { id: asNum, parentId },
      select: { id: true },
    });
    return ok ? ok.id : null;
  }

  const name = toStr(raw);
  if (!name) return null;

  const child = await prisma.category.findFirst({
    where: { name, parentId },
    select: { id: true },
  });
  return child ? child.id : null;
};

// ---------- TEMPLATE ----------
r.get(
  "/template",
  authMiddleware,
  roleMiddleware(["PLANLAMA"]),
  async (_req, res) => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Planlama");

    ws.columns = [
      { header: "stokKodu*", key: "stokKodu", width: 20 },
      { header: "variantKodu", key: "variantKodu", width: 15 },
      { header: "pazar", key: "pazar", width: 12 }, // YURTICI | YURTDISI
      { header: "urunAdi*", key: "urunAdi", width: 30 },
      { header: "ean", key: "ean", width: 20 },
      { header: "marka", key: "marka", width: 20 },
      {
        header: "anaKategoriId* (ID veya Ad)",
        key: "anaKategoriId",
        width: 24,
      },
      { header: "altKategoriId (ID veya Ad)", key: "altKategoriId", width: 24 },
      { header: "aktifMi (true/false)", key: "aktifMi", width: 18 },
    ];

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=planlama-template.xlsx"
    );
    await wb.xlsx.write(res);
    res.end();
  }
);

// ---------- EXPORT ----------
r.get(
  "/export",
  authMiddleware,
  roleMiddleware(["PLANLAMA"]),
  async (_req, res) => {
    const [products, catList] = await Promise.all([
      prisma.product.findMany({
        orderBy: { id: "desc" },
        take: 1000,
      }),
      prisma.category.findMany({ select: { id: true, name: true } }),
    ]);

    const catMap = new Map(catList.map(c => [c.id, c.name]));

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Planlama");
    ws.columns = [
      { header: "stokKodu*", key: "stokKodu", width: 20 },
      { header: "variantKodu", key: "variantKodu", width: 15 },
      { header: "pazar", key: "pazar", width: 12 },
      { header: "urunAdi*", key: "urunAdi", width: 30 },
      { header: "ean", key: "ean", width: 20 },
      { header: "marka", key: "marka", width: 20 },
      {
        header: "anaKategoriId* (ID veya Ad)",
        key: "anaKategoriId",
        width: 24,
      },
      { header: "altKategoriId (ID veya Ad)", key: "altKategoriId", width: 24 },
      { header: "aktifMi (true/false)", key: "aktifMi", width: 18 },
      // Bilgilendirme sütunları (import kullanılmaz)
      { header: "anaKategoriAd (bilgi)", key: "anaKategoriAd", width: 26 },
      { header: "altKategoriAd (bilgi)", key: "altKategoriAd", width: 26 },
    ];

    products.forEach(p => {
      ws.addRow({
        stokKodu: p.stokKodu,
        variantKodu: p.variantKodu ?? "",
        pazar: p.pazar ?? "YURTICI",
        urunAdi: p.urunAdi,
        ean: p.ean ?? "",
        marka: p.marka ?? "",
        anaKategoriId: p.anaKategoriId,
        altKategoriId: p.altKategoriId ?? "",
        aktifMi: p.aktifMi ? "true" : "false",
        anaKategoriAd: catMap.get(p.anaKategoriId) || "",
        altKategoriAd: p.altKategoriId ? catMap.get(p.altKategoriId) || "" : "",
      });
    });

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=planlama-export.xlsx"
    );
    await wb.xlsx.write(res);
    res.end();
  }
);

// ---------- IMPORT ----------
r.post(
  "/upload",
  authMiddleware,
  roleMiddleware(["PLANLAMA"]),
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

      const errors = [];
      let success = 0;

      for (let i = 2; i <= ws.rowCount; i++) {
        const row = ws.getRow(i);

        const stokKodu = toStr(row.getCell(1).value);
        const variantKodu = toStr(row.getCell(2).value) || null;
        const pazar = toStr(row.getCell(3).value) || "YURTICI";
        const urunAdi = toStr(row.getCell(4).value);
        const ean = toStr(row.getCell(5).value) || null;
        const marka = toStr(row.getCell(6).value) || null;
        const anaKatId = await resolveParentCategoryId(row.getCell(7).value);
        const altKatId = await resolveChildCategoryId(
          row.getCell(8).value,
          anaKatId
        );
        const aktifMi = toBool(row.getCell(9).value);

        if (!stokKodu || !urunAdi || anaKatId === null) {
          errors.push({
            row: i,
            error: "Zorunlu alan eksik veya kategori bulunamadı",
          });
          continue;
        }
        // Alt kategori hücresi yazılıysa ama ana kategori altında bulunamadıysa hata
        if (toStr(row.getCell(8).value) && altKatId === null) {
          errors.push({
            row: i,
            error: "Alt kategori, seçilen ana kategori altında bulunamadı",
          });
          continue;
        }

        try {
          await prisma.product.upsert({
            where: { stokKodu },
            update: {
              variantKodu,
              pazar,
              urunAdi,
              ean,
              marka,
              anaKategoriId: anaKatId,
              altKategoriId: altKatId,
              aktifMi,
            },
            create: {
              stokKodu,
              variantKodu,
              pazar,
              urunAdi,
              ean,
              marka,
              anaKategoriId: anaKatId,
              altKategoriId: altKatId,
              aktifMi,
            },
          });
          success++;
        } catch (e) {
          errors.push({ row: i, error: e?.message || "Upsert hatası" });
        }
      }

      return res.json({ success, errors });
    } catch (err) {
      console.error("Planlama upload fatal:", err);
      return res
        .status(500)
        .json({ error: "Excel yükleme hatası", detail: err?.message });
    }
  }
);

export default r;
