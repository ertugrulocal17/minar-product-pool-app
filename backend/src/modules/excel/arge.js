// src/modules/excel/arge.js
import { Router } from "express";
import multer from "multer";
import ExcelJS from "exceljs";
import prisma from "../../config/db.js";
import { authMiddleware, roleMiddleware } from "../../middleware/auth.js";

const r = Router();

// Multer (memory)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
});

// Helpers
const toStr = v => {
  if (v === undefined || v === null) return "";
  if (typeof v === "object" && v.text) return String(v.text).trim();
  return String(v).trim();
};
const yes = s => {
  const x = String(s ?? "")
    .trim()
    .toLowerCase();
  return x === "true" || x === "1" || x === "evet" || x === "yes";
};
const SIZE_KEYS = ["genislik", "derinlik", "yukseklik"];
const IMAGE_HEADERS = [
  "image1",
  "image2",
  "image3",
  "image4",
  "image5",
  "image6",
  "image7",
  "image8",
];

// ------------------ EXPORT ------------------
// GET /excel/arge/export?categoryId=ID&altCategoryId=&q=&onlyMissing=false
r.get("/export", authMiddleware, roleMiddleware(["ARGE"]), async (req, res) => {
  try {
    const categoryId = Number(req.query.categoryId);
    const subCategoryIdRaw =
      req.query.altCategoryId ?? req.query.subCategoryId ?? "";
    const subCategoryId = subCategoryIdRaw ? Number(subCategoryIdRaw) : null;

    if (!Number.isFinite(categoryId)) {
      return res.status(400).json({ error: "categoryId gerekli" });
    }
    const q = (req.query.q ?? "").toString().trim();
    const onlyMissing = yes(req.query.onlyMissing);

    // 1) Kategori alanları
    const allFields = await prisma.categoryField.findMany({
      where: { categoryId },
      orderBy: { id: "asc" },
      select: { key: true, label: true, isRequired: true },
    });

    // Ölçüleri dinamikten çıkar (excel’de ayrı kolonda vereceğiz)
    const dynamicKeys = allFields
      .map(f => f.key)
      .filter(k => !SIZE_KEYS.includes(k));

    const requiredKeysRaw = allFields.filter(f => f.isRequired).map(f => f.key);
    const requiredKeys = requiredKeysRaw.length
      ? requiredKeysRaw
      : allFields.map(f => f.key);

    // 2) Filtre
    const where = { anaKategoriId: categoryId };
    if (subCategoryId) where.altKategoriId = subCategoryId;
    if (q) {
      where.OR = [
        { stokKodu: { contains: q } },
        { urunAdi: { contains: q } },
        { marka: { contains: q } },
        { ean: { contains: q } },
      ];
    }

    // 3) Veri
    const products = await prisma.product.findMany({
      where,
      include: {
        details: true,
        images: { select: { url: true, id: true }, orderBy: { id: "asc" } },
      },
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      take: 2000,
    });

    // 4) Excel
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("ARGE");

    const headers = [
      "stokKodu",
      ...dynamicKeys,
      "aciklama",
      ...SIZE_KEYS, // genislik/derinlik/yukseklik => Product kolonları
      ...IMAGE_HEADERS,
      "autoAdvance (true/false)",
    ];
    ws.addRow(headers);

    const isFilled = val => {
      if (val === null || val === undefined) return false;
      return String(val).trim().length > 0;
    };

    for (const p of products) {
      const detailMap = new Map(
        p.details.map(d => [d.fieldKey, d.value ?? ""])
      );

      // onlyMissing filtresi için kontrol (kategori alanları bazlı)
      let filledRequiredCount = 0;
      for (const k of requiredKeys)
        if (isFilled(detailMap.get(k))) filledRequiredCount++;
      const missingRequiredCount = Math.max(
        0,
        requiredKeys.length - filledRequiredCount
      );
      if (onlyMissing && missingRequiredCount === 0) continue;

      const imgUrls = (p.images || [])
        .map(x => x.url)
        .slice(0, IMAGE_HEADERS.length);
      while (imgUrls.length < IMAGE_HEADERS.length) imgUrls.push("");

      ws.addRow([
        p.stokKodu,
        ...dynamicKeys.map(k => detailMap.get(k) ?? ""),
        p.aciklama ?? "",
        p.genislik ?? "", // <-- Product.genislik
        p.derinlik ?? "", // <-- Product.derinlik
        p.yukseklik ?? "", // <-- Product.yukseklik
        ...imgUrls,
        "",
      ]);
    }

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=arge-export-cat-" +
        categoryId +
        (subCategoryId ? `-sub-${subCategoryId}` : "") +
        ".xlsx"
    );
    await wb.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error("ARGE export error:", err);
    res.status(500).json({ error: "ARGE Excel export hatası" });
  }
});

// ------------------ UPLOAD ------------------
// POST /excel/arge/upload?autoAdvance=false   (form-data: file)
r.post(
  "/upload",
  authMiddleware,
  roleMiddleware(["ARGE"]),
  upload.single("file"),
  async (req, res) => {
    try {
      if (!req.file?.buffer) {
        return res
          .status(400)
          .json({ error: "Dosya gerekli (form-data key: file)" });
      }
      const autoAdvance = yes(req.query.autoAdvance);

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
      const idxOf = name => headers.indexOf(name);
      const stokIdx = idxOf("stokKodu");
      if (stokIdx === -1)
        return res.status(400).json({ error: "stokKodu başlığı gerekli" });

      const aciklamaIdx = idxOf("aciklama");
      const widthIdx = idxOf("genislik");
      const depthIdx = idxOf("derinlik");
      const heightIdx = idxOf("yukseklik");
      const autoAdvIdx = idxOf("autoAdvance (true/false)");
      const imageIdxs = IMAGE_HEADERS.map(h => idxOf(h));

      // Dinamik alanlar (stok/aciklama/ölçüler/imageler/autoAdvance hariç)
      const dynamicKeys = headers.filter(
        h =>
          h &&
          h !== "stokKodu" &&
          h !== "aciklama" &&
          !SIZE_KEYS.includes(h) &&
          !IMAGE_HEADERS.includes(h) &&
          h !== "autoAdvance (true/false)"
      );

      const errors = [];
      let success = 0;

      for (let rIdx = 2; rIdx <= ws.rowCount; rIdx++) {
        const row = ws.getRow(rIdx);
        const cellVal = i => (i < 0 ? "" : toStr(row.getCell(i + 1).value));

        const stokKodu = cellVal(stokIdx);
        if (!stokKodu) {
          errors.push({ row: rIdx, error: "stokKodu boş" });
          continue;
        }

        // Ürünü bul + kategori
        const product = await prisma.product.findUnique({
          where: { stokKodu },
          select: { id: true, anaKategoriId: true, status: true },
        });
        if (!product) {
          errors.push({ row: rIdx, error: `Ürün bulunamadı: ${stokKodu}` });
          continue;
        }

        // Bu kategoride izinli alanlar (dinamikler için)
        const allowed = new Set(
          (
            await prisma.categoryField.findMany({
              where: { categoryId: product.anaKategoriId },
              select: { key: true },
            })
          ).map(f => f.key)
        );

        // Dinamik alanlar (ölçüler hariç)
        for (const key of dynamicKeys) {
          if (!allowed.has(key)) continue;
          const raw = cellVal(idxOf(key));
          if (raw === "") continue;
          await prisma.productDetail.upsert({
            where: {
              productId_fieldKey: { productId: product.id, fieldKey: key },
            },
            update: { value: raw },
            create: { productId: product.id, fieldKey: key, value: raw },
          });
        }

        // Görseller (image1..image8) — replace
        const urls = [];
        for (let i = 0; i < imageIdxs.length; i++) {
          const idx = imageIdxs[i];
          const u = cellVal(idx);
          if (u) urls.push(u);
        }
        await prisma.$transaction(async tx => {
          await tx.productImage.deleteMany({
            where: { productId: product.id },
          });
          if (urls.length) {
            await tx.productImage.createMany({
              data: urls.slice(0, IMAGE_HEADERS.length).map(url => ({
                productId: product.id,
                url,
              })),
            });
          }
        });

        // aciklama + ÖLÇÜLERİ Product'a yaz
        const patch = {};
        if (aciklamaIdx >= 0) {
          const v = cellVal(aciklamaIdx);
          if (v !== "") patch.aciklama = v;
        }
        if (widthIdx >= 0) {
          const v = cellVal(widthIdx);
          if (v !== "") patch.olcuGenislik = v; // Product.genislik
        }
        if (depthIdx >= 0) {
          const v = cellVal(depthIdx);
          if (v !== "") patch.olcuDerinlik = v; // Product.derinlik
        }
        if (heightIdx >= 0) {
          const v = cellVal(heightIdx);
          if (v !== "") patch.olcuYukseklik = v; // Product.yukseklik
        }
        if (Object.keys(patch).length) {
          await prisma.product.update({
            where: { id: product.id },
            data: patch,
          });
        }

        // auto-advance (ARGE → PAKETLEME)
        let advance = autoAdvance;
        if (!advance && autoAdvIdx >= 0) advance = yes(cellVal(autoAdvIdx));
        if (advance && product.status === "AWAITING_ARGE") {
          await prisma.product.update({
            where: { id: product.id },
            data: { status: "AWAITING_PACKAGING" },
          });
          await prisma.log.create({
            data: {
              action: "status_change",
              entityType: "Product",
              entityId: product.id,
              from: "AWAITING_ARGE",
              to: "AWAITING_PACKAGING",
            },
          });
        }

        success++;
      }

      return res.json({ success, errors });
    } catch (err) {
      console.error("ARGE upload error:", err);
      return res
        .status(500)
        .json({ error: "ARGE Excel yükleme hatası", detail: err?.message });
    }
  }
);

export default r;
