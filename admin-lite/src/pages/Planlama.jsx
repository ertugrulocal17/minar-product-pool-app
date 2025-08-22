import { useEffect, useRef, useState } from "react";
import {
  Box,
  Stack,
  Paper,
  Typography,
  Button,
  IconButton,
  Tooltip,
  Divider,
  TableContainer,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Chip,
  LinearProgress,
  Snackbar,
  Alert,
} from "@mui/material";
import CloudDownloadIcon from "@mui/icons-material/CloudDownload";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import AddIcon from "@mui/icons-material/Add";
import RefreshIcon from "@mui/icons-material/Refresh";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

const STATUS_COLORS = {
  AWAITING_ARGE: "warning",
  IN_ARGE: "info",
  READY: "success",
  REJECTED: "error",
};

export default function Planlama() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [snack, setSnack] = useState({
    open: false,
    message: "",
    severity: "info",
  });
  const fileRef = useRef(null);
  const nav = useNavigate();

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await api.get("/products");
      const data = (res.data || []).filter((r) => r.status === "AWAITING_ARGE");
      setRows(data);
    } catch (err) {
      if (err.response?.status === 401) {
        nav("/login");
      } else {
        setSnack({
          open: true,
          message: "Veriler alınırken hata oluştu.",
          severity: "error",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTemplate = async () => {
    try {
      const res = await api.get("/excel/planlama/template", {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = "planlama-template.xlsx";
      a.click();
      setSnack({
        open: true,
        message: "Şablon indirildi.",
        severity: "success",
      });
    } catch {
      setSnack({
        open: true,
        message: "Şablon indirilemedi.",
        severity: "error",
      });
    }
  };

  const handleExport = async () => {
    try {
      const res = await api.get("/excel/planlama/export", {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = "planlama-export.xlsx";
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

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      const { data } = await api.post("/excel/planlama/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setSnack({
        open: true,
        message: `Yükleme tamamlandı · Başarılı: ${
          data?.success ?? 0
        } · Hatalı: ${data?.errors?.length ?? 0}`,
        severity: "success",
      });
      fetchData();
    } catch {
      setSnack({ open: true, message: "Yükleme hatası.", severity: "error" });
    } finally {
      // aynı dosyayı tekrar seçebilsin diye input’u sıfırla
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <Box>
      {/* Header + Toolbar */}
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ mb: 2 }}
      >
        <Typography variant="h6">Planlama</Typography>
        <Stack direction="row" spacing={1}>
          <Tooltip title="Şablon indir">
            <span>
              <Button
                variant="outlined"
                startIcon={<CloudDownloadIcon />}
                onClick={handleTemplate}
                disabled={loading}
              >
                Şablon
              </Button>
            </span>
          </Tooltip>
          <Tooltip title="Excel’e aktar">
            <span>
              <Button
                variant="outlined"
                startIcon={<FileDownloadIcon />}
                onClick={handleExport}
                disabled={loading}
              >
                Excel’e Aktar
              </Button>
            </span>
          </Tooltip>
          <input ref={fileRef} type="file" hidden onChange={handleImport} />
          <Tooltip title="Excel ile yükle">
            <Button
              variant="contained"
              startIcon={<CloudUploadIcon />}
              onClick={() => fileRef.current?.click()}
            >
              Excel ile Yükle
            </Button>
          </Tooltip>
          <Tooltip title="Tekil ürün ekle">
            <Button
              variant="contained"
              color="secondary"
              startIcon={<AddIcon />}
              onClick={() => nav("/urun/yeni")}
            >
              Tekil Ürün
            </Button>
          </Tooltip>
          <Tooltip title="Yenile">
            <IconButton onClick={fetchData} disabled={loading}>
              <RefreshIcon />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      <Paper variant="outlined">
        {loading && <LinearProgress />}
        <Divider />

        {/* Boş durum */}
        {!loading && rows.length === 0 ? (
          <Stack
            alignItems="center"
            justifyContent="center"
            sx={{ py: 8, textAlign: "center" }}
            spacing={1.5}
          >
            <Inventory2Icon fontSize="large" />
            <Typography variant="subtitle1">
              Gösterilecek kayıt bulunamadı
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Aşağı eklenen ürünler “AWAITING_ARGE” durumunda listelenir.
            </Typography>
          </Stack>
        ) : (
          <TableContainer>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell width={80}>ID</TableCell>
                  <TableCell>Stok Kodu</TableCell>
                  <TableCell>Ürün Adı</TableCell>
                  <TableCell>Marka</TableCell>
                  <TableCell>EAN</TableCell>
                  <TableCell>Durum</TableCell>
                  <TableCell align="right" width={120}>
                    Düzenle
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((r) => (
                  <TableRow hover key={r.id}>
                    <TableCell>{r.id}</TableCell>
                    <TableCell sx={{ fontWeight: 500 }}>{r.stokKodu}</TableCell>
                    <TableCell>{r.urunAdi}</TableCell>
                    <TableCell>{r.marka || "—"}</TableCell>
                    <TableCell>{r.ean || "—"}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={r.status}
                        color={STATUS_COLORS[r.status] || "default"}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Button
                        size="small"
                        variant="text"
                        onClick={() => nav(`/urun/planlama/${r.id}`)}
                      >
                        Düzenle
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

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
