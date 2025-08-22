import path from "path";
import express from "express";
import { corsMw } from "./config/cors.js";
import authRoutes from "./modules/auth/routes.js";
import categoryRoutes from "./modules/categories/routes.js";
import productRoutes from "./modules/products/routes.js";
import planlamaExcelRoutes from "./modules/excel/planlama.js";
import argeExcelRoutes from "./modules/excel/arge.js";
import paketlemeExcelRoutes from "./modules/excel/paketleme.js";
import productImageRoutes, { uploadDir } from "./modules/images/routes.js";
import containerRoutes from "./modules/container/routes.js";

const app = express();
app.use(corsMw);

app.get("/health", (_req, res) => res.json({ ok: true, ts: Date.now() }));

// const __dirname = process.cwd();
// app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/uploads", express.static(uploadDir));

app.get("/health", (_req, res) => res.json({ ok: true, ts: Date.now() }));

// 🚨 ÖNEMLİ: Upload rotalarını ÖNCE bağla (JSON parser YOK)

app.use("/products", productImageRoutes);

// JSON isteyen rotalarda yalnızca orada parser kullan
app.use("/auth", express.json({ limit: "10mb" }), authRoutes);
app.use("/categories", express.json({ limit: "10mb" }), categoryRoutes);
app.use("/products", express.json({ limit: "10mb" }), productRoutes);
app.use(
  "/excel/planlama",
  express.json({ limit: "10mb" }),
  planlamaExcelRoutes
);
app.use("/excel/arge", express.json({ limit: "10mb" }), argeExcelRoutes);
app.use(
  "/excel/paketleme",
  express.json({ limit: "10mb" }),
  paketlemeExcelRoutes
);

app.use("/containers", containerRoutes);

export default app;
