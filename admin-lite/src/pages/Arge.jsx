import { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Stack,
  Paper,
  Typography,
  Button,
  IconButton,
  Tooltip,
  Divider,
  TextField,
  MenuItem,
  Alert,
  Switch,
  FormControlLabel,
  TableContainer,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Chip,
  LinearProgress,
  Snackbar,
  Dialog,
  DialogContent,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import RefreshIcon from "@mui/icons-material/Refresh";
import ImageSearchIcon from "@mui/icons-material/ImageSearch";
import CloseIcon from "@mui/icons-material/Close";
import api from "../services/api";
import { useNavigate } from "react-router-dom";

const STATUS_COLORS = {
  AWAITING_ARGE: "warning",
  IN_ARGE: "info",
  READY: "success",
  REJECTED: "error",
};

const STATUS_OPTIONS = [
  { value: "", label: "(Tümü)" },
  { value: "AWAITING_ARGE", label: "ARGE Bekliyor" },
  { value: "IN_ARGE", label: "ARGE'de" },
  { value: "READY", label: "Hazır" },
  { value: "REJECTED", label: "Reddedildi" },
];

export default function Arge() {
  const apiBase = import.meta.env.VITE_API_URL || "http://localhost:3000";
  const buildImg = (u) =>
    !u ? "" : u.startsWith("http") ? u : `${apiBase}${u}`;

  const nav = useNavigate();

  const [cats, setCats] = useState([]);
  const [subs, setSubs] = useState([]);
  const [catId, setCatId] = useState("");
  const [subCatId, setSubCatId] = useState("");

  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [onlyMissing, setOnlyMissing] = useState(false);

  const [page, setPage] = useState(1);
  const [pageSize] = useState(50);

  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [requiredKeys, setRequiredKeys] = useState([]);

  const [loading, setLoading] = useState(false);
  const [snack, setSnack] = useState({
    open: false,
    message: "",
    severity: "info",
  });

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewSrc, setPreviewSrc] = useState("");
  const fileRef = useRef(null);

  const openPreview = (src) => {
    if (!src) return;
    setPreviewSrc(buildImg(src));
    setPreviewOpen(true);
  };
  const closePreview = () => setPreviewOpen(false);

  // Kategoriler
  useEffect(() => {
    api
      .get("/categories")
      .then((r) => {
        const roots = (r.data || []).filter((c) => c.parentId == null);
        setCats(roots);
      })
      .catch(() => setCats([]));
  }, []);

  // Alt kategori
  useEffect(() => {
    if (!catId) {
      setSubs([]);
      setSubCatId("");
      return;
    }
    api
      .get(`/categories/${catId}/subs`)
      .then((r) => {
        setSubs(r.data || []);
        setSubCatId("");
        setPage(1);
      })
      .catch(() => {
        setSubs([]);
        setSubCatId("");
      });
  }, [catId]);

  // Debounce (300ms) - arama
  useEffect(() => {
    const t = setTimeout(() => {
      setQ(qInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [qInput]);

  const fetchList = async () => {
    if (!catId) return;
    setLoading(true);
    try {
      const { data } = await api.get("/products/for-arge", {
        params: {
          categoryId: catId,
          altCategoryId: subCatId || undefined,
          q,
          status,
          page,
          pageSize,
          onlyMissing,
        },
      });
      setRows(data.items || []);
      setTotal(data.total || 0);
      setRequiredKeys(data.requiredKeys || []);
    } catch (e) {
      if (e.response?.status === 401) {
        nav("/login");
      } else {
        setSnack({
          open: true,
          message: e.response?.data?.error || "Liste alınamadı.",
          severity: "error",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catId, subCatId, q, status, page, onlyMissing]);

  const exportData = async () => {
    if (!catId)
      return setSnack({
        open: true,
        message: "Lütfen kategori seçin.",
        severity: "warning",
      });
    try {
      const res = await api.get(
        `excel/arge/export?categoryId=${catId}` +
          `${subCatId ? `&altCategoryId=${subCatId}` : ""}` +
          `${onlyMissing ? `&onlyMissing=true` : ""}`,
        { responseType: "blob" }
      );
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `arge-export-cat-${catId}${
        subCatId ? `-alt-${subCatId}` : ""
      }.xlsx`;
      a.click();
      setSnack({
        open: true,
        message: "Excel dışa aktarıldı.",
        severity: "success",
      });
    } catch {
      setSnack({
        open: true,
        message: "Dışa aktarma başarısız.",
        severity: "error",
      });
    }
  };

  const uploadFile = async (e) => {
    if (!catId)
      return setSnack({
        open: true,
        message: "Lütfen kategori seçin.",
        severity: "warning",
      });
    const f = e.target.files?.[0];
    if (!f) return;
    const fd = new FormData();
    fd.append("file", f);
    try {
      const { data } = await api.post(
        `excel/arge/upload?categoryId=${catId}` +
          `${subCatId ? `&altCategoryId=${subCatId}` : ""}` +
          `&autoAdvance=false`,
        fd,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      setSnack({
        open: true,
        message: `Yükleme tamamlandı · Başarılı: ${
          data?.success ?? 0
        } · Hatalı: ${data?.errors?.length ?? 0}`,
        severity: "success",
      });
      fetchList();
    } catch (e2) {
      setSnack({
        open: true,
        message: e2.response?.data?.error || "Yükleme hatası.",
        severity: "error",
      });
    } finally {
      // aynı dosyayı tekrar seçebilmek için input’u sıfırla
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const pages = useMemo(
    () => Math.max(1, Math.ceil(total / pageSize)),
    [total, pageSize]
  );

  return (
    <Box>
      {/* Header + Actions */}
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ mb: 2 }}
      >
        <Typography variant="h6">ARGE</Typography>
        <Stack direction="row" spacing={1}>
          <Tooltip title="Excel’e aktar">
            <span>
              <Button
                variant="outlined"
                startIcon={<FileDownloadIcon />}
                onClick={exportData}
                disabled={!catId || loading}
              >
                Excel’e Aktar
              </Button>
            </span>
          </Tooltip>
          <input ref={fileRef} type="file" hidden onChange={uploadFile} />
          <Tooltip title="Excel ile yükle">
            <Button
              variant="contained"
              startIcon={<CloudUploadIcon />}
              onClick={() => fileRef.current?.click()}
              disabled={!catId}
            >
              Excel ile Yükle
            </Button>
          </Tooltip>
          <Tooltip title="Yenile">
            <IconButton onClick={fetchList} disabled={loading}>
              <RefreshIcon />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      {/* Filters */}
      <Paper variant="outlined" sx={{ p: 1.5, mb: 1.5 }}>
        <Stack direction="row" spacing={2} flexWrap="wrap" alignItems="center">
          <TextField
            select
            size="small"
            label="Ana Kategori"
            value={catId}
            onChange={(e) => {
              setCatId(e.target.value);
              setPage(1);
            }}
            sx={{ minWidth: 220 }}
          >
            {cats.map((c) => (
              <MenuItem key={c.id} value={c.id}>
                {c.name}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            size="small"
            label="Alt Kategori"
            value={subCatId}
            onChange={(e) => {
              setSubCatId(e.target.value);
              setPage(1);
            }}
            sx={{ minWidth: 220 }}
            disabled={!subs.length}
          >
            <MenuItem value="">(Hepsi)</MenuItem>
            {subs.map((s) => (
              <MenuItem key={s.id} value={s.id}>
                {s.name}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            size="small"
            label="Ara (stok/isim/EAN)"
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            sx={{ minWidth: 260 }}
            InputProps={{ endAdornment: <SearchIcon fontSize="small" /> }}
          />

          <TextField
            select
            size="small"
            label="Durum"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            sx={{ minWidth: 180 }}
          >
            {STATUS_OPTIONS.map((o) => (
              <MenuItem key={o.value} value={o.value}>
                {o.label}
              </MenuItem>
            ))}
          </TextField>

          <FormControlLabel
            control={
              <Switch
                checked={onlyMissing}
                onChange={(e) => {
                  setOnlyMissing(e.target.checked);
                  setPage(1);
                }}
              />
            }
            label="Sadece eksik zorunlu alanlar"
          />

          <Box sx={{ flexGrow: 1 }} />
          <Typography variant="body2" color="text.secondary">
            {total} kayıt
          </Typography>
        </Stack>
      </Paper>

      {/* Table */}
      <Paper variant="outlined">
        {loading && <LinearProgress />}
        <Divider />
        <TableContainer>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell>Resim</TableCell>
                <TableCell>Stok Kodu</TableCell>
                <TableCell>Ürün Adı</TableCell>
                <TableCell>EAN</TableCell>
                <TableCell>Marka</TableCell>
                <TableCell>Eksik Zorunlu</TableCell>
                <TableCell>Tamamlanma %</TableCell>
                <TableCell>Durum</TableCell>
                <TableCell>Son Güncelleme</TableCell>
                <TableCell align="right">Düzenle</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r) => (
                <TableRow hover key={r.id}>
                  <TableCell>
                    {r.coverImageUrl ? (
                      <Box
                        onClick={() => openPreview(r.coverImageUrl)}
                        sx={{
                          width: 84,
                          height: 84,
                          borderRadius: 1,
                          overflow: "hidden",
                          cursor: "zoom-in",
                          boxShadow: 1,
                          "&:hover": { opacity: 0.9 },
                        }}
                      >
                        <img
                          src={buildImg(r.coverImageUrl)}
                          alt={r.urunAdi}
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                            display: "block",
                          }}
                        />
                      </Box>
                    ) : (
                      <Chip
                        size="small"
                        variant="outlined"
                        icon={<ImageSearchIcon />}
                        label="Yok"
                      />
                    )}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 500 }}>{r.stokKodu}</TableCell>
                  <TableCell>{r.urunAdi}</TableCell>
                  <TableCell>{r.ean || "—"}</TableCell>
                  <TableCell>{r.marka || "—"}</TableCell>
                  <TableCell>
                    {r.missingRequiredCount > 0 ? (
                      <Chip
                        size="small"
                        color="warning"
                        label={r.missingRequiredCount}
                      />
                    ) : (
                      <Chip size="small" color="success" label="0" />
                    )}
                  </TableCell>
                  <TableCell>
                    <Chip size="small" label={`${r.completionRate}%`} />
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={r.status}
                      color={STATUS_COLORS[r.status] || "default"}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>
                    {r.updatedAt ? new Date(r.updatedAt).toLocaleString() : "—"}
                  </TableCell>
                  <TableCell align="right">
                    <Button
                      size="small"
                      variant="text"
                      onClick={() => nav(`/urun/arge/${r.id}`)}
                    >
                      Düzenle
                    </Button>
                  </TableCell>
                </TableRow>
              ))}

              {!loading && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={10}>
                    <Alert severity="info" icon={false} sx={{ my: 2 }}>
                      Bu kriterlerde ürün bulunamadı.
                    </Alert>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Pagination (basit) */}
        <Stack direction="row" justifyContent="flex-end" sx={{ p: 1 }}>
          <TextField
            size="small"
            label="Sayfa"
            type="number"
            value={page}
            onChange={(e) => setPage(Math.max(1, Number(e.target.value) || 1))}
            sx={{ width: 100 }}
            inputProps={{ min: 1 }}
          />
          <Box sx={{ px: 1, display: "flex", alignItems: "center" }}>
            <Typography variant="body2" color="text.secondary">
              / {Math.max(1, Math.ceil(total / pageSize))}
            </Typography>
          </Box>
        </Stack>
      </Paper>

      {/* Toasts */}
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

      {/* Image preview */}
      <Dialog open={previewOpen} onClose={closePreview} maxWidth="lg" fullWidth>
        <IconButton
          aria-label="Kapat"
          onClick={closePreview}
          sx={{ position: "absolute", top: 8, right: 8, zIndex: 1 }}
        >
          <CloseIcon />
        </IconButton>
        <DialogContent sx={{ p: 0, bgcolor: "black" }}>
          {previewSrc && (
            <img
              src={previewSrc}
              alt=""
              style={{
                width: "100%",
                height: "auto",
                display: "block",
                maxHeight: "80vh",
                objectFit: "contain",
              }}
              onClick={closePreview}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Zorunlu alan bilgisi */}
      {requiredKeys.length > 0 && (
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ mt: 1, display: "block" }}
        >
          Zorunlu alanlar: {requiredKeys.join(", ")}
        </Typography>
      )}
    </Box>
  );
}
