import { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Stack,
  Paper,
  Typography,
  TextField,
  MenuItem,
  Button,
  Checkbox,
  FormControlLabel,
  Divider,
  Snackbar,
  Alert,
  CircularProgress,
  Tooltip,
  IconButton,
} from "@mui/material";
import SaveIcon from "@mui/icons-material/Save";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import AddBoxIcon from "@mui/icons-material/AddBox";
import api from "../services/api";
import { useNavigate } from "react-router-dom";

export default function NewProduct() {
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

  const [saving, setSaving] = useState(false);
  const [snack, setSnack] = useState({
    open: false,
    message: "",
    severity: "info",
  });

  // Ana kategoriler
  useEffect(() => {
    api
      .get("/categories", { params: { onlyParents: true } })
      .then((res) => setCategories(res.data || []))
      .catch(() => setCategories([]));
  }, []);

  // Alt kategoriler (ana kategori değişince)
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
    const missing = [];
    if (!form.stokKodu?.trim()) missing.push("Stok Kodu");
    if (!form.urunAdi?.trim()) missing.push("Ürün Adı");
    if (!form.anaKategoriId) missing.push("Ana Kategori");
    return missing;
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

      await api.post("/products", payload);
      setSnack({
        open: true,
        message: "Ürün oluşturuldu.",
        severity: "success",
      });
      navigate("/planlama");
    } catch (err) {
      setSnack({
        open: true,
        message: err?.response?.data?.error || "Oluşturma hatası.",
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
          <AddBoxIcon />
          <Typography variant="h6">Planlama — Yeni Ürün</Typography>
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
                disabled={saving}
              >
                Kaydet
              </Button>
            </span>
          </Tooltip>
        </Stack>
      </Stack>

      {/* Form */}
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack spacing={2}>
          <TextField
            fullWidth
            label="Stok Kodu *"
            name="stokKodu"
            value={form.stokKodu}
            onChange={handleChange}
            autoFocus
          />

          <TextField
            fullWidth
            label="Ürün Adı *"
            name="urunAdi"
            value={form.urunAdi}
            onChange={handleChange}
          />

          {/* Ana / Alt Kategori */}
          <TextField
            select
            fullWidth
            label="Ana Kategori *"
            name="anaKategoriId"
            value={form.anaKategoriId}
            onChange={handleChange}
            helperText="Zorunlu alan"
          >
            <MenuItem value="">Ana Kategori Seç</MenuItem>
            {categories.map((cat) => (
              <MenuItem key={cat.id} value={cat.id}>
                {cat.name}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            fullWidth
            label="Alt Kategori"
            name="altKategoriId"
            value={form.altKategoriId}
            onChange={handleChange}
            disabled={!subCategories.length}
          >
            <MenuItem value="">(Seçim yok)</MenuItem>
            {subCategories.map((sub) => (
              <MenuItem key={sub.id} value={sub.id}>
                {sub.name}
              </MenuItem>
            ))}
          </TextField>

          {/* Pazar */}
          <TextField
            select
            fullWidth
            label="Pazar"
            name="pazar"
            value={form.pazar}
            onChange={handleChange}
          >
            <MenuItem value="YURTICI">Yurt İçi</MenuItem>
            <MenuItem value="YURTDISI">Yurt Dışı</MenuItem>
          </TextField>

          {/* Diğer alanlar */}
          <TextField
            fullWidth
            label="EAN"
            name="ean"
            value={form.ean}
            onChange={handleChange}
            inputProps={{ inputMode: "numeric" }}
          />

          <TextField
            fullWidth
            label="Marka"
            name="marka"
            value={form.marka}
            onChange={handleChange}
          />

          <TextField
            fullWidth
            label="Varyant Kodu"
            name="variantKodu"
            value={form.variantKodu}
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
              startIcon={saving ? <CircularProgress size={16} /> : <SaveIcon />}
              onClick={handleSave}
              disabled={saving}
            >
              Kaydet
            </Button>
          </Stack>
        </Stack>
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
