import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Box, CircularProgress } from "@mui/material";
import api from "../services/api";
import AccessDenied from "../pages/AccessDenided";

/**
 * allow: ['ADMIN','PLANNING', ...]
 * Provider yok; her mount'ta /auth/me çağırır.
 * Basit cache için sessionStorage kullanıyoruz (isteğe bağlı).
 */
export default function RequireRole({ allow = [], children }) {
  const [state, setState] = useState({ loading: true, role: null, ok: false });

  useEffect(() => {
    let mounted = true;
    const cached = sessionStorage.getItem("role");
    if (cached) {
      if (mounted) setState({ loading: false, role: cached, ok: true });
      return;
    }
    api
      .get("/auth/me")
      .then(({ data }) => {
        const role = data?.role;
        if (role) sessionStorage.setItem("role", role); // küçük cache
        if (mounted) setState({ loading: false, role, ok: true });
      })
      .catch((err) => {
        // 401 ise login'e yönlendir
        if (mounted) setState({ loading: false, role: null, ok: false });
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (state.loading) {
    return (
      <Box sx={{ display: "grid", placeItems: "center", minHeight: 200 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!state.ok) return <Navigate to="/login" replace />;

  const role = state.role;
  if (!allow.includes(role) && role !== "ADMIN") {
    return <AccessDenied />;
  }

  return children;
}
