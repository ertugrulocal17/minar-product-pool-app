import { Router } from "express";
import prisma from "../../config/db.js";
import { authMiddleware, roleMiddleware } from "../../middleware/auth.js";

const r = Router();

r.get(
  "/for-packaging",
  authMiddleware,
  roleMiddleware(["PAKETLEME", "ADMIN"]),
  async (req, res) => {
    const page = Number(req.query.page) || 1;
    const pageSize = Number(req.query.pageSize) || 50;
    const q = (req.query.q ?? "").toString().trim();

    const where = { status: "AWAITING_PACKAGING" };
    if (q) {
      where.OR = [
        { stokKodu: { contains: q } },
        { urunAdi: { contains: q } },
        { marka: { contains: q } },
        { ean: { contains: q } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { packages: true },
        orderBy: { updatedAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.product.count({ where }),
    ]);

    res.json({
      items: items.map(p => ({
        id: p.id,
        stokKodu: p.stokKodu,
        urunAdi: p.urunAdi,
        ean: p.ean,
        marka: p.marka,
        status: p.status,
        updatedAt: p.updatedAt,
        packageCount: p.packages.length,
      })),
      total,
    });
  }
);

// Paketleri getir
r.get(
  "/:id/packages",
  authMiddleware,
  roleMiddleware(["PAKETLEME", "ADMIN"]),
  async (req, res) => {
    const id = Number(req.params.id);
    const list = await prisma.package.findMany({
      where: { productId: id },
      orderBy: { siraNo: "asc" },
    });
    res.json(list);
  }
);

// Paketleri kaydet (replace) + opsiyonel autoPublish
r.put(
  "/:id/packages",
  authMiddleware,
  roleMiddleware(["PAKETLEME", "ADMIN"]),
  async (req, res) => {
    const id = Number(req.params.id);
    const { packages = [], autoPublish = false } = req.body;

    if (!Array.isArray(packages) || packages.length === 0) {
      return res.status(400).json({ error: "packages boş olamaz" });
    }

    await prisma.$transaction(async tx => {
      await tx.package.deleteMany({ where: { productId: id } });
      await tx.package.createMany({
        data: packages.slice(0, 8).map(p => ({
          productId: id,
          siraNo: p.siraNo,
          en: p.en,
          boy: p.boy,
          yukseklik: p.yukseklik,
          kilo: p.kilo,
        })),
      });
      if (autoPublish) {
        await tx.product.update({
          where: { id },
          data: { status: "READY_FOR_PUBLISH" },
        });
      }
    });

    res.json({ ok: true });
  }
);

// GET /products?status=&q=&categoryId=
r.get(
  "/",
  authMiddleware,
  roleMiddleware(["ADMIN", "PLANLAMA"]),
  async (req, res) => {
    const { status, q, categoryId } = req.query;
    const where = {};

    if (status) where.status = status;
    if (categoryId) where.anaKategoriId = Number(categoryId);
    if (q) {
      where.OR = [
        { stokKodu: { contains: q } },
        { urunAdi: { contains: q } },
        { marka: { contains: q } },
        { ean: { contains: q } },
      ];
    }

    const items = await prisma.product.findMany({
      where,
      orderBy: { id: "desc" },
      take: 200,
    });
    res.json(items);
  }
);

// POST /products  (PLANLAMA + ADMIN)
r.post("/", authMiddleware, roleMiddleware(["PLANLAMA"]), async (req, res) => {
  const {
    stokKodu,
    variantKodu,
    pazar,
    urunAdi,
    ean,
    marka,
    anaKategoriId,
    altKategoriId,
    aktifMi,
  } = req.body;

  if (!stokKodu || !urunAdi || !anaKategoriId) {
    return res
      .status(400)
      .json({ error: "stokKodu, urunAdi, anaKategoriId zorunlu" });
  }

  try {
    const created = await prisma.product.create({
      data: {
        stokKodu,
        variantKodu: variantKodu ?? null,
        pazar: pazar ?? "YURTICI",
        urunAdi,
        ean: ean ?? null,
        marka: marka ?? null,
        anaKategoriId: Number(anaKategoriId),
        altKategoriId: altKategoriId ? Number(altKategoriId) : null,
        aktifMi: typeof aktifMi === "boolean" ? aktifMi : true,
      },
    });
    res.json(created);
  } catch (e) {
    if (e.code === "P2002") {
      // unique stokKodu
      return res.status(409).json({ error: "stokKodu zaten var" });
    }
    return res.status(500).json({ error: "Ürün oluşturulamadı" });
  }
});
// GET /products/for-arge?categoryId=1&q=&status=&page=1&pageSize=50&onlyMissing=false
r.get(
  "/for-arge",
  authMiddleware,
  roleMiddleware(["ARGE"]),
  async (req, res) => {
    try {
      const categoryId = Number(req.query.categoryId);
      if (!Number.isFinite(categoryId)) {
        return res.status(400).json({ error: "categoryId gerekli" });
      }
      const altCategoryIdRaw = req.query.altCategoryId;
      const altCategoryId =
        altCategoryIdRaw !== undefined && altCategoryIdRaw !== ""
          ? Number(altCategoryIdRaw)
          : null;
      const q = (req.query.q ?? "").toString().trim();
      const onlyMissing =
        (req.query.onlyMissing ?? "false").toString().toLowerCase() === "true";
      const page = Math.max(1, Number(req.query.page ?? 1));
      const pageSize = Math.min(
        200,
        Math.max(1, Number(req.query.pageSize ?? 50))
      );
      const skip = (page - 1) * pageSize;
      const take = pageSize;

      // 1) Bu kategorinin alanları
      const fields = await prisma.categoryField.findMany({
        where: { categoryId },
        orderBy: { id: "asc" },
        select: { key: true, isRequired: true },
      });
      const requiredKeysRaw = fields.filter(f => f.isRequired).map(f => f.key);
      const allKeys = fields.map(f => f.key);
      const requiredKeys =
        requiredKeysRaw.length > 0 ? requiredKeysRaw : allKeys;

      // 2) Filtreler
      const where = { anaKategoriId: categoryId };
      if (altCategoryId !== null && Number.isFinite(altCategoryId)) {
        where.altKategoriId = altCategoryId;
      }
      if (q) {
        where.OR = [
          { stokKodu: { contains: q } },
          { urunAdi: { contains: q } },
          { marka: { contains: q } },
          { ean: { contains: q } },
        ];
      }

      // 3) Veri çek
      const [total, products] = await Promise.all([
        prisma.product.count({ where }),
        prisma.product.findMany({
          where,
          include: {
            details: true, // 👈 zorunlu alanları hesaplamak için
            images: {
              select: { url: true },
              orderBy: { id: "asc" },
              take: 1, // 👈 sadece ilk resmi al
            },
          },
          orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
          skip,
          take,
        }),
      ]);

      // 4) Dolu/eksik hesaplama
      const isFilled = val => {
        if (val === null || val === undefined) return false;
        const s = String(val).trim();
        return s.length > 0;
      };

      const items = products.map(p => {
        const detailMap = new Map(
          p.details.map(d => [d.fieldKey, d.value ?? ""])
        );
        let filledRequiredCount = 0;
        for (const key of requiredKeys) {
          const v = detailMap.get(key);
          if (isFilled(v)) filledRequiredCount++;
        }
        const requiredCount = requiredKeys.length;
        const missingRequiredCount = Math.max(
          0,
          requiredCount - filledRequiredCount
        );
        const completionRate =
          requiredCount === 0
            ? 100
            : Math.round((filledRequiredCount / requiredCount) * 100);

        return {
          id: p.id,
          stokKodu: p.stokKodu,
          urunAdi: p.urunAdi,
          marka: p.marka,
          ean: p.ean,
          status: p.status,
          updatedAt: p.updatedAt,
          requiredCount,
          filledRequiredCount,
          missingRequiredCount,
          completionRate,
          coverImageUrl: p.images?.[0]?.url || null, // 👈 ilk resim
        };
      });

      const filtered = onlyMissing
        ? items.filter(x => x.missingRequiredCount > 0)
        : items;

      return res.json({
        page,
        pageSize,
        total,
        count: filtered.length,
        requiredKeys,
        items: filtered,
      });
    } catch (err) {
      console.error("for-arge error:", err);
      return res.status(500).json({ error: "Listeleme hatası" });
    }
  }
);
// GET /products/:id/details  (dinamik alanlar)
r.get("/:id/details", authMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) return res.status(404).json({ error: "Ürün bulunamadı" });

  const fields = await prisma.categoryField.findMany({
    where: { categoryId: product.anaKategoriId },
    orderBy: { id: "asc" },
  });
  const values = await prisma.productDetail.findMany({
    where: { productId: id },
  });

  const data = fields.map(f => ({
    key: f.key,
    label: f.label,
    fieldType: f.fieldType,
    isRequired: f.isRequired,
    value: values.find(v => v.fieldKey === f.key)?.value ?? "",
  }));
  res.json({ categoryId: product.anaKategoriId, fields: data });
});
// GET /products/:id
// src/modules/products/routes.js  (GET /products/:id)

r.get("/:id", authMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  const product = await prisma.product.findUnique({
    where: { id },
  });
  if (!product) return res.status(404).json({ error: "Ürün bulunamadı" });

  // Ana ve alt kategorileri çek
  const catIds = [product.anaKategoriId, product.altKategoriId].filter(Boolean);

  const cats = catIds.length
    ? await prisma.category.findMany({
        where: { id: { in: catIds } },
        select: { id: true, name: true },
      })
    : [];

  const anaKategori = cats.find(c => c.id === product.anaKategoriId) || null;
  const altKategori = product.altKategoriId
    ? cats.find(c => c.id === product.altKategoriId) || null
    : null;

  // Frontend’in beklediği shape’de döndür
  res.json({
    ...product,
    anaKategori, // { id, name }
    altKategori, // { id, name } | null
  });
});

// PUT /products/:id
r.put(
  "/:id",
  authMiddleware,
  roleMiddleware(["ARGE", "PLANLAMA", "ADMIN"]),
  async (req, res) => {
    const id = Number(req.params.id);

    // Sadece primitive alanları al
    const {
      details,
      packages,
      id: _,
      createdAt,
      updatedAt,
      ...plainFields
    } = req.body;

    const normDec = v =>
      v === undefined || v === null || v === "" ? null : Number(v);
    const patchDims = {
      ...(req.body.hasOwnProperty("olcuDerinlik") && {
        olcuDerinlik: normDec(req.body.olcuDerinlik),
      }),
      ...(req.body.hasOwnProperty("olcuGenislik") && {
        olcuGenislik: normDec(req.body.olcuGenislik),
      }),
      ...(req.body.hasOwnProperty("olcuYukseklik") && {
        olcuYukseklik: normDec(req.body.olcuYukseklik),
      }),
    };
    try {
      const updated = await prisma.product.update({
        where: { id },
        data: { ...plainFields, ...patchDims },
      });
      res.json(updated);
    } catch (err) {
      console.error(err);
      res
        .status(500)
        .json({ error: "Ürün güncellenemedi", detail: err.message });
    }
  }
);

// PUT /products/:id/details  (dinamik alanları toplu kaydet)
r.put(
  "/:id/details",
  authMiddleware,
  roleMiddleware(["ARGE"]),
  async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id))
      return res.status(400).json({ error: "Geçersiz id" });

    // 1) Ürün ve kategori
    const product = await prisma.product.findUnique({
      where: { id },
      select: { id: true, anaKategoriId: true },
    });
    if (!product) return res.status(404).json({ error: "Ürün bulunamadı" });

    // 2) Bu kategoriye ait izinli alanlar (whitelist)
    const allowedKeys = new Set(
      (
        await prisma.categoryField.findMany({
          where: { categoryId: product.anaKategoriId },
          select: { key: true },
        })
      ).map(f => f.key)
    );

    // 3) Payload'u normalize et: hem {fields:[{key,value}]} hem { key: value } destekle
    const raw = req.body?.fields ?? req.body ?? {};
    const entries = Array.isArray(raw)
      ? raw.map(i => [i.key, i.value])
      : Object.entries(raw);

    // Debug (istersen kısa süre aç)
    // console.log('ALLOWED:', [...allowedKeys]);
    // console.log('INCOMING:', entries);

    // 4) Upsert
    for (const [key, val] of entries) {
      if (!allowedKeys.has(key)) continue; // bu kategoriye ait değilse atla
      const parsed = val == null ? "" : String(val); // tip normalizasyonu
      // Boş string kaydetmek istemiyorsan şu satırı aç:
      // if (parsed === '') continue;

      await prisma.productDetail.upsert({
        where: { productId_fieldKey: { productId: id, fieldKey: key } },
        update: { value: parsed },
        create: { productId: id, fieldKey: key, value: parsed },
      });
    }

    res.json({ ok: true });
  }
);

export default r;
