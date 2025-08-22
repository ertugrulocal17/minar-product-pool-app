import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../services/api";
import {
  Box,
  Stack,
  Paper,
  Typography,
  TextField,
  MenuItem,
  Select,
  Button,
  Checkbox,
  FormControlLabel,
  Divider,
  CircularProgress,
  Snackbar,
  Alert,
  Tooltip,
} from "@mui/material";
import SaveIcon from "@mui/icons-material/Save";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import EditNoteIcon from "@mui/icons-material/EditNote";

export default function ProductDetailPlanlama() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    stokKodu: "",
    variantKodu: "",
    pazar: "YURTICI",
    urunAdi: "",
    ean: "",
    marka: "",
    anaKategoriId: "",
    altKategoriId: "",
    aktifMi: true,
  });
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [snack, setSnack] = useState({
    open: false,
    message: "",
    severity: "info",
  });

  // Kategoriler + Ürün detay
  useEffect(() => {
    const run = async () => {
      try {
        const [{ data: cats }, { data: prod }] = await Promise.all([
          api.get("/categories", { params: { onlyParents: true } }),
          api.get(`/products/${id}`),
        ]);

        setCategories(cats || []);

        const {
          id: _pid,
          status: _st,
          createdAt: _c,
          updatedAt: _u,
          details: _d,
          packages: _p,
          images: _i,
          aciklama: _a,
          olcu: _o,
          ...rest
        } = prod || {};

        setForm((prev) => ({ ...prev, ...rest }));

        if (rest?.anaKategoriId) {
          const { data: subs } = await api.get(
            `/categories/${rest.anaKategoriId}/subs`
          );
          setSubCategories(subs || []);
        }
      } catch (e) {
        setSnack({
          open: true,
          message: e?.response?.data?.error || "Ürün getirilemedi.",
          severity: "error",
        });
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [id]);

  // Ana kategori değişince alt kategoriler
  useEffect(() => {
    if (!form.anaKategoriId) {
      setSubCategories([]);
      setForm((p) => ({ ...p, altKategoriId: "" }));
      return;
    }
    api
      .get(`/categories/${form.anaKategoriId}/subs`)
      .then((r) => setSubCategories(r.data || []))
      .catch(() => setSubCategories([]));
  }, [form.anaKategoriId]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const requiredMissing = useMemo(() => {
    const m = [];
    if (!form.stokKodu?.trim()) m.push("Stok Kodu");
    if (!form.urunAdi?.trim()) m.push("Ürün Adı");
    if (!form.anaKategoriId) m.push("Ana Kategori");
    return m;
  }, [form]);

  const handleSave = async () => {
    if (requiredMissing.length) {
      setSnack({
        open: true,
        message: `Zorunlu alan(lar): ${requiredMissing.join(", ")}`,
        severity: "warning",
      });
      return;
    }

    try {
      setSaving(true);
      const payload = {
        stokKodu: form.stokKodu.trim(),
        variantKodu: form.variantKodu?.trim() || null,
        pazar: form.pazar || "YURTICI",
        urunAdi: form.urunAdi.trim(),
        ean: form.ean?.trim() || null,
        marka: form.marka?.trim() || null,
        anaKategoriId: form.anaKategoriId ? Number(form.anaKategoriId) : null,
        altKategoriId: form.altKategoriId ? Number(form.altKategoriId) : null,
        aktifMi: !!form.aktifMi,
      };

      await api.put(`/products/${id}`, payload);
      setSnack({
        open: true,
        message: "Ürün başarıyla güncellendi.",
        severity: "success",
      });
      navigate("/planlama");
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
          <EditNoteIcon />
          <Typography variant="h6">Planlama — Ürün Düzenle</Typography>
        </Stack>
        <Stack direction="row" spacing={1}>
          <Tooltip title="Geri">
            <span>
              <Button
                variant="text"
                startIcon={<ArrowBackIcon />}
                onClick={() => navigate(-1)}
                disabled={saving}
              >
                Geri
              </Button>
            </span>
          </Tooltip>
          <Tooltip title="Kaydet">
            <span>
              <Button
                variant="contained"
                startIcon={
                  saving ? <CircularProgress size={16} /> : <SaveIcon />
                }
                onClick={handleSave}
                disabled={saving || loading}
              >
                Kaydet
              </Button>
            </span>
          </Tooltip>
        </Stack>
      </Stack>

      {/* Form */}
      <Paper variant="outlined" sx={{ p: 2 }}>
        {loading ? (
          <Stack alignItems="center" sx={{ py: 6 }}>
            <CircularProgress />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Yükleniyor…
            </Typography>
          </Stack>
        ) : (
          <Stack spacing={2}>
            <TextField
              fullWidth
              label="Stok Kodu *"
              name="stokKodu"
              value={form.stokKodu}
              onChange={handleChange}
            />

            <TextField
              fullWidth
              label="Ürün Adı *"
              name="urunAdi"
              value={form.urunAdi}
              onChange={handleChange}
            />

            {/* Ana / Alt Kategori */}
            <Select
              fullWidth
              displayEmpty
              name="anaKategoriId"
              value={form.anaKategoriId || ""}
              onChange={handleChange}
            >
              <MenuItem value="">Ana Kategori Seç *</MenuItem>
              {categories.map((cat) => (
                <MenuItem key={cat.id} value={cat.id}>
                  {cat.name}
                </MenuItem>
              ))}
            </Select>

            <Select
              fullWidth
              displayEmpty
              name="altKategoriId"
              value={form.altKategoriId || ""}
              onChange={handleChange}
              disabled={!subCategories.length}
            >
              <MenuItem value="">Alt Kategori Seç</MenuItem>
              {subCategories.map((sub) => (
                <MenuItem key={sub.id} value={sub.id}>
                  {sub.name}
                </MenuItem>
              ))}
            </Select>

            {/* Pazar */}
            <Select
              fullWidth
              name="pazar"
              value={form.pazar}
              onChange={handleChange}
            >
              <MenuItem value="YURTICI">Yurt İçi</MenuItem>
              <MenuItem value="YURTDISI">Yurt Dışı</MenuItem>
            </Select>

            {/* Diğer alanlar */}
            <TextField
              fullWidth
              label="EAN"
              name="ean"
              value={form.ean || ""}
              onChange={handleChange}
            />
            <TextField
              fullWidth
              label="Marka"
              name="marka"
              value={form.marka || ""}
              onChange={handleChange}
            />
            <TextField
              fullWidth
              label="Varyant Kodu"
              name="variantKodu"
              value={form.variantKodu || ""}
              onChange={handleChange}
            />

            <FormControlLabel
              control={
                <Checkbox
                  checked={!!form.aktifMi}
                  name="aktifMi"
                  onChange={handleChange}
                />
              }
              label="Aktif mi"
            />

            <Divider />

            <Stack direction="row" spacing={1} justifyContent="flex-end">
              <Button
                variant="text"
                startIcon={<ArrowBackIcon />}
                onClick={() => navigate(-1)}
                disabled={saving}
              >
                Vazgeç
              </Button>
              <Button
                variant="contained"
                startIcon={
                  saving ? <CircularProgress size={16} /> : <SaveIcon />
                }
                onClick={handleSave}
                disabled={saving}
              >
                Kaydet
              </Button>
            </Stack>
          </Stack>
        )}
      </Paper>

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
