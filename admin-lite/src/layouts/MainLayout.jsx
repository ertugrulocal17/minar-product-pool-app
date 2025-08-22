import { Outlet, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Box,
  Drawer,
  List,
  ListItemButton,
  ListItemText,
  ListItemIcon,
  Toolbar,
  AppBar,
  Typography,
  Collapse,
  Button,
  Divider,
} from "@mui/material";
import LogoutIcon from "@mui/icons-material/Logout";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import DesignServicesIcon from "@mui/icons-material/DesignServices"; // Planlama
import BiotechIcon from "@mui/icons-material/Biotech"; // Arge
import AllInboxIcon from "@mui/icons-material/AllInbox"; // Paketleme
import PointOfSaleIcon from "@mui/icons-material/PointOfSale"; // Satış
import PublicIcon from "@mui/icons-material/Public";
import ExpandLess from "@mui/icons-material/ExpandLess";
import ExpandMore from "@mui/icons-material/ExpandMore";
import GitHubIcon from "@mui/icons-material/GitHub";

import { useState, useMemo } from "react";

const drawerWidth = 240;

const linkStyle = ({ isActive }) => ({
  textDecoration: "none",
  color: "inherit",
  backgroundColor: isActive ? "rgba(0,0,0,0.08)" : "transparent",
  borderRadius: 8,
});

export default function MainLayout() {
  const { pathname } = useLocation();
  const nav = useNavigate();
  const [openProducts, setOpenProducts] = useState(
    // Ürünler dropdown’ını, alt route’lardayken açık başlat
    useMemo(() => pathname.startsWith("/urunler/"), [pathname])
  );
  const handleLogout = () => {
    localStorage.removeItem("token");
    sessionStorage.removeItem("role");
    nav("/login");
  };
  return (
    <Box sx={{ display: "flex" }}>
      <AppBar position="fixed" sx={{ zIndex: (t) => t.zIndex.drawer + 1 }}>
        <Toolbar>
          <Typography variant="h6">Admin</Typography>
        </Toolbar>
      </AppBar>

      <Drawer
        variant="permanent"
        sx={{
          "& .MuiDrawer-paper": {
            width: drawerWidth,
            boxSizing: "border-box",
            p: 1.5,
            display: "flex",
            flexDirection: "column",
          },
        }}
        open
      >
        <Toolbar />
        <Box sx={{ flex: 1, overflowY: "auto" }}>
          <List sx={{ gap: 0.5 }}>
            <ListItemButton
              onClick={() => setOpenProducts((v) => !v)}
              sx={{ borderRadius: 1 }}
            >
              <ListItemIcon>
                <Inventory2Icon />
              </ListItemIcon>
              <ListItemText primary="Ürünler" />
              {openProducts ? <ExpandLess /> : <ExpandMore />}
            </ListItemButton>
            <Collapse in={openProducts} timeout="auto" unmountOnExit>
              <List component="div" disablePadding sx={{ pl: 4 }}>
                <ListItemButton
                  component={NavLink}
                  to="/urunler/bekleyen"
                  style={linkStyle}
                  sx={{ borderRadius: 1 }}
                >
                  <ListItemIcon>
                    <HourglassEmptyIcon />
                  </ListItemIcon>
                  <ListItemText primary="Bekleyen" />
                </ListItemButton>

                <ListItemButton
                  component={NavLink}
                  to="/urunler/tamamlanan"
                  style={linkStyle}
                  sx={{ borderRadius: 1 }}
                >
                  <ListItemIcon>
                    <CheckCircleOutlineIcon />
                  </ListItemIcon>
                  <ListItemText primary="Tamamlanan" />
                </ListItemButton>
              </List>
            </Collapse>

            {/* DİĞER MENÜLER */}
            <ListItemButton
              component={NavLink}
              to="/planlama"
              style={linkStyle}
              sx={{ borderRadius: 1 }}
            >
              <ListItemIcon>
                <DesignServicesIcon />
              </ListItemIcon>
              <ListItemText primary="Planlama" />
            </ListItemButton>

            <ListItemButton
              component={NavLink}
              to="/arge"
              style={linkStyle}
              sx={{ borderRadius: 1 }}
            >
              <ListItemIcon>
                <BiotechIcon />
              </ListItemIcon>
              <ListItemText primary="Arge" />
            </ListItemButton>

            <ListItemButton
              component={NavLink}
              to="/paketleme"
              style={linkStyle}
              sx={{ borderRadius: 1 }}
            >
              <ListItemIcon>
                <AllInboxIcon />
              </ListItemIcon>
              <ListItemText primary="Paketleme" />
            </ListItemButton>

            <ListItemButton
              component={NavLink}
              to="/satis"
              style={linkStyle}
              sx={{ borderRadius: 1 }}
            >
              <ListItemIcon>
                <PointOfSaleIcon />
              </ListItemIcon>
              <ListItemText primary="Satış" />
            </ListItemButton>

            <ListItemButton
              component={NavLink}
              to="/satis"
              style={linkStyle}
              sx={{ borderRadius: 1 }}
            >
              <ListItemIcon>
                <PublicIcon />
              </ListItemIcon>
              <ListItemText primary="İhracat" />
            </ListItemButton>
          </List>
        </Box>
        {/* ÜRÜNLER - DROPDOWN */}
        <Divider sx={{ my: 1 }}>
          <Box sx={{ p: 1 }}>
            <Button
              variant="outlined"
              color="error"
              fullWidth
              startIcon={<LogoutIcon />}
              onClick={handleLogout}
            >
              Log Out
            </Button>
          </Box>
        </Divider>
      </Drawer>

      <Box component="main" sx={{ flexGrow: 1, p: 3, ml: `${drawerWidth}px` }}>
        <Toolbar />
        <Outlet />
        <Box
          sx={{
            position: "fixed",
            bottom: 10,
            right: 20,
            fontSize: "0.75rem",
            color: "text.secondary",
            display: "flex",
            alignItems: "center",
            gap: 0.5,
            opacity: 0.7,
            "&:hover": { opacity: 1 },
          }}
        >
          © {new Date().getFullYear()} — Developed by{" "}
          <a
            href="https://github.com/ertugrulocal17"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              color: "inherit",
              textDecoration: "none",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            <GitHubIcon fontSize="small" /> ertugrulocal17
          </a>
        </Box>
      </Box>
    </Box>
  );
}
