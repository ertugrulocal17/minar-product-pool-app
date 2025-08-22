import React, { useState } from "react";
import { Box, TextField, Button, Typography, Paper } from "@mui/material";
import api from "../services/api";
import { useNavigate } from "react-router-dom";
import minarImg from "../assets/minar.png";
import logo from "../assets/logo.png";

const Login = () => {
  const [email, setEmail] = useState("admin@minar.com");
  const [password, setPassword] = useState("admin123");
  const [err, setErr] = useState("");
  const nav = useNavigate();

  const submit = async () => {
    setErr("");
    try {
      const { data } = await api.post("/auth/login", { email, password });
      localStorage.setItem("token", data.token);
      nav("/planlama");
    } catch (e) {
      setErr(e.response?.data?.error || "Giriş başarısız");
    }
  };

  return (
    <Box sx={{ display: "flex", height: "100vh" }}>
      {/* Sol taraf - arka plan görsel + overlay + slogan */}
      <Box
        sx={{
          flex: 1,
          position: "relative",
          backgroundImage: `url(${minarImg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          display: { xs: "none", md: "block" },
        }}
      >
        {/* Siyah overlay */}
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "white",
            textAlign: "center",
            px: 3,
          }}
        ></Box>
      </Box>

      {/* Sağ taraf - login form */}
      <Box
        sx={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          p: 4,
        }}
      >
        <Paper
          elevation={3}
          sx={{
            width: "100%",
            maxWidth: 400,
            p: 4,
            display: "flex",
            flexDirection: "column",
            gap: 2,
          }}
        >
          {/* Logo */}
          <Box sx={{ textAlign: "center", mb: 2 }}>
            <img src={logo} alt="Minar Logo" style={{ maxWidth: "200px" }} />
          </Box>

          <Typography variant="h6" textAlign="center">
            Giriş Yap
          </Typography>

          <TextField
            label="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            fullWidth
          />
          <TextField
            label="Şifre"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            fullWidth
          />
          {err && <Typography color="error">{err}</Typography>}
          <Button variant="contained" onClick={submit} fullWidth>
            Giriş Yap
          </Button>
        </Paper>
      </Box>
    </Box>
  );
};

export default Login;
