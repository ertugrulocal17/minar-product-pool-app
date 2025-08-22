import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Stack,
  Paper,
  Typography,
  Grid,
  TextField,
  Button,
  Card,
  CardContent,
  Divider,
  CircularProgress,
  Snackbar,
  Alert,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";
import { useParams, useNavigate } from "react-router-dom";
import api from "../services/api";

const MAX_PACKAGES = 50; // UI'da da 1–8 diyoruz, burada hizaladık
const emptyPkg = () => ({ en: "", boy: "", yukseklik: "", kilo: "" });

export default function PaketlemeDetail() {
  const { id } = useParams();
  const nav = useNavigate();

  const [product, setProduct] = useState(null);
  const [count, setCount] = useState(1);
  const [pkgs, setPkgs] = useState(
    Array.from({ length: MAX_PACKAGES }, emptyPkg)
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [snack, setSnack] = useState({
    open: false,
    message: "",
    severity: "info",
  });

  useEffect(() => {
    (async () => {
      try {
        const [{ data: p }, { data: list }] = await Promise.all([
          api.get(`/products/${id}`),
          api.get(`/products/${id}/packages`),
        ]);
        setProduct(p);

        const next = Array.from({ length: MAX_PACKAGES }, emptyPkg);
        (list || []).forEach((it, i) => {
          if (i < next.length)
            next[i] = {
              en: String(it.en ?? ""),
              boy: String(it.boy ?? ""),
              yukseklik: String(it.yukseklik ?? ""),
              kilo: String(it.kilo ?? ""),
            };
        });
        setPkgs(next);
        setCount(Math.max(1, Math.min(MAX_PACKAGES, (list || []).length || 1)));
      } catch (e) {
        setSnack({
          open: true,
          message: e?.response?.data?.error || "Veriler getirilemedi.",
          severity: "error",
        });
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const handleNum = (v) => {
    const n = Math.max(1, Math.min(MAX_PACKAGES, Number(v) || 1));
    setCount(n);
  };

  const changeField = (idx, key, val) => {
    setPkgs((prev) => {
      const next = prev.slice();
      next[idx] = { ...next[idx], [key]: val };
      return next;
    });
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const payload = [];
      for (let i = 0; i < count; i++) {
        const row = pkgs[i];
        const en = Number(row.en);
        const boy = Number(row.boy);
        const yuk = Number(row.yukseklik);
        const kilo = Number(row.kilo);
        if (![en, boy, yuk, kilo].every((n) => Number.isFinite(n) && n > 0)) {
          setSnack({
            open: true,
            message: `P${i + 1} alanlarını sayısal ve > 0 girin.`,
            severity: "warning",
          });
          return;
        }
        payload.push({ siraNo: i + 1, en, boy, yukseklik: yuk, kilo });
      }

      await api.put(`/products/${id}/packages`, {
        packages: payload,
        autoPublish: true,
      });
      setSnack({ open: true, message: "Kaydedildi.", severity: "success" });
      nav("/paketleme");
    } catch (e) {
      setSnack({
        open: true,
        message: e?.response?.data?.error || "Kaydetme hatası.",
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
        <Typography variant="h6">Paketleme — Ürün Detayı</Typography>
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

      {/* Ürün özeti */}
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
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Typography>
                  <b>Kategori:</b>{" "}
                  {product.anaKategori?.name || product.anaKategoriId}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Typography>
                  <b>Durum:</b> {product.status}
                </Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </Paper>

      {/* Paket sayısı */}
      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
          <TextField
            label={`Paket Sayısı (1-${MAX_PACKAGES})`}
            type="number"
            value={count}
            onChange={(e) => handleNum(e.target.value)}
            sx={{ width: 200 }}
            inputProps={{ min: 1, max: MAX_PACKAGES }}
          />
          <Typography variant="body2" color="text.secondary">
            Toplam {count} paket tanımlanacak.
          </Typography>
        </Stack>
      </Paper>

      {/* Paket kartları */}
      <Grid container spacing={2} sx={{ mb: 2 }}>
        {Array.from({ length: count }).map((_, i) => (
          <Grid item xs={12} md={6} key={i}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                  Paket {i + 1}
                </Typography>
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2, 1fr)",
                    gap: 1,
                  }}
                >
                  <TextField
                    label="En (cm)"
                    value={pkgs[i].en}
                    onChange={(e) => changeField(i, "en", e.target.value)}
                    type="number"
                    inputProps={{ step: "0.1", min: "0" }}
                  />
                  <TextField
                    label="Boy (cm)"
                    value={pkgs[i].boy}
                    onChange={(e) => changeField(i, "boy", e.target.value)}
                    type="number"
                    inputProps={{ step: "0.1", min: "0" }}
                  />
                  <TextField
                    label="Yükseklik (cm)"
                    value={pkgs[i].yukseklik}
                    onChange={(e) =>
                      changeField(i, "yukseklik", e.target.value)
                    }
                    type="number"
                    inputProps={{ step: "0.1", min: "0" }}
                  />
                  <TextField
                    label="Kilo (kg)"
                    value={pkgs[i].kilo}
                    onChange={(e) => changeField(i, "kilo", e.target.value)}
                    type="number"
                    inputProps={{ step: "0.01", min: "0" }}
                  />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Divider sx={{ mb: 2 }} />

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
