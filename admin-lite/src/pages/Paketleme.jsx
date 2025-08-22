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
  Alert,
  TableContainer,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Chip,
  LinearProgress,
  Pagination,
  Snackbar,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import RefreshIcon from "@mui/icons-material/Refresh";
import AllInboxIcon from "@mui/icons-material/AllInbox";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

export default function Paketleme() {
  const nav = useNavigate();

  const [rows, setRows] = useState([]);
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(50);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(false);
  const [snack, setSnack] = useState({
    open: false,
    message: "",
    severity: "info",
  });
  const fileRef = useRef(null);

  // debounce (300ms)
  useEffect(() => {
    const t = setTimeout(() => {
      setQ(qInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [qInput]);

  const fetchList = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/products/for-packaging", {
        params: { q, page, pageSize },
      });
      setRows(data.items || []);
      setTotal(data.total || 0);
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
    fetchList(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, page]);

  const exportData = async () => {
    try {
      const res = await api.get(
        `/excel/paketleme/export${q ? `?q=${encodeURIComponent(q)}` : ""}`,
        {
          responseType: "blob",
        }
      );
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = "paketleme-export.xlsx";
      a.click();
      setSnack({
        open: true,
        message: "Excel dışa aktarıldı.",
        severity: "success",
      });
    } catch (e) {
      setSnack({
        open: true,
        message: e.response?.data?.error || "Dışa aktarma başarısız.",
        severity: "error",
      });
    }
  };

  const uploadFile = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const fd = new FormData();
    fd.append("file", f);
    try {
      const { data } = await api.post(
        `/excel/paketleme/upload?autoPublish=true`,
        fd,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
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
        <Stack direction="row" spacing={1} alignItems="center">
          <AllInboxIcon />
          <Typography variant="h6">Paketleme</Typography>
          <Typography variant="body2" color="text.secondary">
            ({total} kayıt)
          </Typography>
        </Stack>
        <Stack direction="row" spacing={1}>
          <Tooltip title="Excel’e aktar">
            <span>
              <Button
                variant="outlined"
                startIcon={<FileDownloadIcon />}
                onClick={exportData}
                disabled={loading}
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
        <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
          <TextField
            size="small"
            label="Ara (stok/isim/EAN)"
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            sx={{ minWidth: 260 }}
            InputProps={{ endAdornment: <SearchIcon fontSize="small" /> }}
          />
          <Box sx={{ flexGrow: 1 }} />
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
                <TableCell>Stok Kodu</TableCell>
                <TableCell>Ürün Adı</TableCell>
                <TableCell>Mevcut Paket</TableCell>
                <TableCell>Durum</TableCell>
                <TableCell>Son Güncelleme</TableCell>
                <TableCell align="right">Düzenle</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r) => (
                <TableRow hover key={r.id}>
                  <TableCell sx={{ fontWeight: 500 }}>{r.stokKodu}</TableCell>
                  <TableCell>{r.urunAdi}</TableCell>
                  <TableCell>
                    <Chip size="small" label={`${r.packageCount || 0}`} />
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={r.status || "—"}
                      variant="outlined"
                      color={
                        r.status === "PACK_READY"
                          ? "success"
                          : r.status === "PACK_IN_PROGRESS"
                          ? "info"
                          : r.status === "PACK_MISSING"
                          ? "warning"
                          : "default"
                      }
                    />
                  </TableCell>
                  <TableCell>
                    {r.updatedAt ? new Date(r.updatedAt).toLocaleString() : "—"}
                  </TableCell>
                  <TableCell align="right">
                    <Button
                      size="small"
                      variant="text"
                      onClick={() => nav(`/urun/paketleme/${r.id}`)}
                    >
                      Düzenle
                    </Button>
                  </TableCell>
                </TableRow>
              ))}

              {!loading && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6}>
                    <Alert severity="info" icon={false} sx={{ my: 2 }}>
                      Kriterlere uygun ürün yok.
                    </Alert>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Pagination */}
        <Stack direction="row" justifyContent="flex-end" sx={{ p: 1 }}>
          <Pagination
            count={pages}
            page={page}
            onChange={(_e, v) => setPage(v)}
          />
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
    </Box>
  );
}
