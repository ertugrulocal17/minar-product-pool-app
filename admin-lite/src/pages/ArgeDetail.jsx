import { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Stack,
  Paper,
  Typography,
  TextField,
  Button,
  Grid,
  Card,
  CardContent,
  Divider,
  Snackbar,
  Alert,
  CircularProgress,
} from "@mui/material";
import SaveIcon from "@mui/icons-material/Save";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ImageIcon from "@mui/icons-material/Image";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { useParams, useNavigate } from "react-router-dom";
import api from "../services/api";

export default function ArgeDetail() {
  const { id } = useParams();
  const nav = useNavigate();

  const apiBase = import.meta.env.VITE_API_URL || "http://localhost:3000";
  const buildImg = (u) =>
    !u ? "" : u.startsWith("http") ? u : `${apiBase}${u}`;

  const [imgs, setImgs] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const [product, setProduct] = useState(null);

  // Dinamik kategori alanları
  const [fields, setFields] = useState([]);
  const [values, setValues] = useState({});

  // Açıklama & Ölçü
  const [aciklama, setAciklama] = useState("");
  const [olcuDerinlik, setOlcuDerinlik] = useState("");
  const [olcuGenislik, setOlcuGenislik] = useState("");
  const [olcuYukseklik, setOlcuYukseklik] = useState("");

  const [snack, setSnack] = useState({
    open: false,
    message: "",
    severity: "info",
  });
  const fileRef = useRef(null);

  useEffect(() => {
    const run = async () => {
      try {
        // 1) Planlama alanları
        const prodRes = await api.get(`/products/${id}`);
        setProduct(prodRes.data);
        setAciklama(prodRes.data.aciklama || "");
        setOlcuDerinlik(prodRes.data.olcuDerinlik ?? "");
        setOlcuGenislik(prodRes.data.olcuGenislik ?? "");
        setOlcuYukseklik(prodRes.data.olcuYukseklik ?? "");

        // 2) Dinamik kategori alanları
        const detailRes = await api.get(`/products/${id}/details`);
        setFields(detailRes.data?.fields || []);
        const map = Object.fromEntries(
          (detailRes.data?.fields || []).map((f) => [f.key, f.value ?? ""])
        );
        setValues(map);

        // 3) Görseller
        const imgRes = await api.get(`/products/${id}/images`);
        setImgs(imgRes.data || []);
      } catch (e) {
        setSnack({
          open: true,
          message: e?.response?.data?.error || "Veriler getirilemedi.",
          severity: "error",
        });
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [id]);

  const handleFieldChange = (key, val) => {
    setValues((prev) => ({ ...prev, [key]: val }));
  };

  const onUploadImages = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const fd = new FormData();
      for (const f of files) fd.append("images", f); // field adı 'images' OLMALI
      // axios boundary'yi kendisi ekler, header set etmeyin
      const { data } = await api.post(`/products/${id}/images`, fd);
      setImgs(data.items || []);
      setSnack({
        open: true,
        message: "Görseller yüklendi.",
        severity: "success",
      });
    } catch (err) {
      setSnack({
        open: true,
        message: err?.response?.data?.error || "Yükleme hatası.",
        severity: "error",
      });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const onDeleteImage = async (imageId) => {
    if (!window.confirm("Bu görsel silinsin mi?")) return;
    try {
      await api.delete(`/products/images/${imageId}`);
      setImgs((prev) => prev.filter((i) => i.id !== imageId));
      setSnack({ open: true, message: "Görsel silindi.", severity: "success" });
    } catch (err) {
      setSnack({
        open: true,
        message: err?.response?.data?.error || "Silme hatası.",
        severity: "error",
      });
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      // 1) Dinamik alanlar
      await api.put(`/products/${id}/details`, {
        fields: Object.entries(values).map(([key, value]) => ({ key, value })),
      });

      // 2) Açıklama / Ölçüler
      await api.put(`/products/${id}`, {
        aciklama,
        olcuDerinlik: olcuDerinlik === "" ? null : Number(olcuDerinlik),
        olcuGenislik: olcuGenislik === "" ? null : Number(olcuGenislik),
        olcuYukseklik: olcuYukseklik === "" ? null : Number(olcuYukseklik),
      });

      // 3) Tamamlama kontrolü → status advance
      const requiredFields = fields.some((f) => f.isRequired)
        ? fields.filter((f) => f.isRequired)
        : fields;
      const missing = requiredFields.filter((f) => !values[f.key]);
      if (missing.length === 0) {
        await api.put(`/products/${id}`, { status: "AWAITING_PACKAGING" });
      }

      setSnack({ open: true, message: "Kaydedildi.", severity: "success" });
      nav("/arge");
    } catch (err) {
      setSnack({
        open: true,
        message: err?.response?.data?.error || "Kaydetme hatası.",
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading || !product) {
    return (
      <Paper
        variant="outlined"
        sx={{ p: 4, display: "grid", placeItems: "center" }}
      >
        <Stack alignItems="center">
          <CircularProgress />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Yükleniyor…
          </Typography>
        </Stack>
      </Paper>
    );
  }

  return (
    <Box>
      {/* Üst bar */}
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ mb: 2 }}
      >
        <Stack direction="row" spacing={1} alignItems="center">
          <Typography variant="h6">ARGE — Ürün Detayı</Typography>
        </Stack>
        <Stack direction="row" spacing={1}>
          <Button
            variant="text"
            startIcon={<ArrowBackIcon />}
            onClick={() => nav(-1)}
            disabled={saving}
          >
            Geri
          </Button>
          <Button
            variant="contained"
            startIcon={saving ? <CircularProgress size={16} /> : <SaveIcon />}
            onClick={handleSave}
            disabled={saving}
          >
            Kaydet
          </Button>
        </Stack>
      </Stack>

      {/* Planlama Özeti */}
      <Paper variant="outlined" sx={{ mb: 2 }}>
        <Card elevation={0}>
          <CardContent>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6} md={3}>
                <Typography>
                  <b>Stok Kodu:</b> {product.stokKodu}
                </Typography>
                <Typography>
                  <b>Ürün Adı:</b> {product.urunAdi}
                </Typography>
                <Typography>
                  <b>Pazar:</b> {product.pazar}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Typography>
                  <b>Ana Kategori:</b> {product.anaKategori?.name}
                </Typography>
                <Typography>
                  <b>Alt Kategori:</b> {product.altKategori?.name || "—"}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Typography>
                  <b>EAN:</b> {product.ean || "—"}
                </Typography>
                <Typography>
                  <b>Marka:</b> {product.marka || "—"}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Typography>
                  <b>Varyant Kodu:</b> {product.variantKodu || "—"}
                </Typography>
                <Typography>
                  <b>Aktif mi:</b> {product.aktifMi ? "Evet" : "Hayır"}
                </Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </Paper>

      {/* Dinamik Alanlar */}
      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle1" sx={{ mb: 1 }}>
          Dinamik Alanlar
        </Typography>
        <Grid container spacing={2}>
          {fields.map((f) => (
            <Grid item xs={12} sm={6} key={f.key}>
              <TextField
                label={`${f.label}${f.isRequired ? " *" : ""}`}
                value={values[f.key] || ""}
                onChange={(e) => handleFieldChange(f.key, e.target.value)}
                fullWidth
              />
            </Grid>
          ))}
          {fields.length === 0 && (
            <Grid item xs={12}>
              <Typography variant="body2" color="text.secondary">
                Bu kategori için dinamik alan tanımı yok.
              </Typography>
            </Grid>
          )}
        </Grid>
      </Paper>

      {/* Açıklama & Ölçü */}
      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle1" sx={{ mb: 1 }}>
          Açıklama & Ölçü
        </Typography>
        <TextField
          label="Ürün Açıklaması"
          value={aciklama}
          onChange={(e) => setAciklama(e.target.value)}
          fullWidth
          multiline
          rows={3}
          sx={{ mb: 2 }}
        />
        <Grid container spacing={2}>
          <Grid item xs={12} sm={4}>
            <TextField
              label="Derinlik (cm)"
              value={olcuDerinlik}
              onChange={(e) => setOlcuDerinlik(e.target.value)}
              fullWidth
              type="number"
              slotProps={{ step: "0.1", min: "0" }}
            />
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField
              label="Genişlik (cm)"
              value={olcuGenislik}
              onChange={(e) => setOlcuGenislik(e.target.value)}
              fullWidth
              type="number"
              slotProps={{ step: "0.1", min: "0" }}
            />
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField
              label="Yükseklik (cm)"
              value={olcuYukseklik}
              onChange={(e) => setOlcuYukseklik(e.target.value)}
              fullWidth
              type="number"
              slotProps={{ step: "0.1", min: "0" }}
            />
          </Grid>
        </Grid>
      </Paper>

      {/* Ürün Görselleri */}
      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
          <ImageIcon />
          <Typography variant="subtitle1">Ürün Görselleri</Typography>
          <Box sx={{ flexGrow: 1 }} />
          <input
            ref={fileRef}
            type="file"
            hidden
            multiple
            accept="image/*"
            onChange={onUploadImages}
          />
          <Button
            variant="contained"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? "Yükleniyor…" : "Resim Yükle"}
          </Button>
        </Stack>

        <Divider sx={{ mb: 2 }} />

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(140px,1fr))",
            gap: 2,
          }}
        >
          {imgs.map((img) => (
            <Box
              key={img.id}
              sx={{ border: "1px solid #eee", borderRadius: 2, p: 1 }}
            >
              <Box
                sx={{
                  width: "100%",
                  aspectRatio: "1/1",
                  overflow: "hidden",
                  borderRadius: 1,
                  mb: 1,
                  bgcolor: "#fafafa",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <img
                  src={buildImg(img.url)}
                  alt="product"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              </Box>
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
              >
                <Typography variant="caption" color="text.secondary">
                  #{img.id}
                </Typography>
                <Button
                  size="small"
                  color="error"
                  startIcon={<DeleteOutlineIcon />}
                  onClick={() => onDeleteImage(img.id)}
                >
                  Sil
                </Button>
              </Stack>
            </Box>
          ))}

          {imgs.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              Henüz görsel yok. “Resim Yükle” ile ekleyin.
            </Typography>
          )}
        </Box>
      </Paper>

      {/* Alt aksiyonlar */}
      <Stack direction="row" justifyContent="flex-end">
        <Button
          variant="contained"
          startIcon={saving ? <CircularProgress size={16} /> : <SaveIcon />}
          onClick={handleSave}
          disabled={saving}
        >
          Kaydet
        </Button>
      </Stack>

      {/* Snackbar */}
      <Snackbar
        open={snack.open}
        autoHideDuration={3000}
        onClose={() => setSnack((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={() => setSnack((s) => ({ ...s, open: false }))}
          severity={snack.severity}
          variant="filled"
          sx={{ width: "100%" }}
        >
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
