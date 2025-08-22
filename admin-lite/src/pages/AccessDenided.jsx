import { Box, Paper, Stack, Typography, Button } from "@mui/material";
import LockPersonIcon from "@mui/icons-material/LockPerson";
import HomeIcon from "@mui/icons-material/Home";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useNavigate } from "react-router-dom";

export default function AccessDenied() {
  const nav = useNavigate();
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 4,
        display: "grid",
        placeItems: "center",
        minHeight: "40vh",
        borderStyle: "dashed",
      }}
    >
      <Stack spacing={1.5} sx={{ textAlign: "center", maxWidth: 520 }}>
        <LockPersonIcon fontSize="large" />
        <Typography variant="h6">Bu sayfayı görüntüleme izniniz yok</Typography>
        <Typography variant="body2" color="text.secondary">
          Hesabınızın rolü bu içeriğe erişim için uygun değil. Gerekirse
          yöneticinizle iletişime geçin.
        </Typography>
        <Stack
          direction="row"
          spacing={1}
          justifyContent="center"
          sx={{ mt: 1 }}
        >
          <Button startIcon={<ArrowBackIcon />} onClick={() => nav(-1)}>
            Geri
          </Button>
          <Button
            variant="contained"
            startIcon={<HomeIcon />}
            onClick={() => nav("/dashboard")}
          >
            Ana sayfaya dön
          </Button>
        </Stack>
      </Stack>
    </Paper>
  );
}
