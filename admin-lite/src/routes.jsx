import { lazy } from "react";
import { Navigate, useRoutes } from "react-router-dom";
import MainLayout from "./layouts/MainLayout.jsx";
import RequireRole from "./components/RequireRole.jsx";

const Login = lazy(() => import("./pages/Login.jsx"));
const Dashboard = lazy(() => import("./pages/Dashboard.jsx"));

const UrunBekleyen = lazy(() => import("./pages/Bekleyen.jsx"));
const UrunTamamlanan = lazy(() => import("./pages/Tamamlanan.jsx"));

const Planlama = lazy(() => import("./pages/Planlama.jsx"));
const NewProduct = lazy(() => import("./pages/NewProduct.jsx"));
const ProductDetailPlanlama = lazy(() =>
  import("./pages/ProductDetailPlanlama.jsx")
);

const Arge = lazy(() => import("./pages/Arge.jsx"));
const ArgeDetail = lazy(() => import("./pages/ArgeDetail.jsx"));
const Paketleme = lazy(() => import("./pages/Paketleme.jsx"));
const PaketlemeDetail = lazy(() => import("./pages/PaketlemeDetail.jsx"));
const Satis = lazy(() => import("./pages/Satis.jsx"));

export default function Router() {
  return useRoutes([
    { path: "/", element: <Navigate to="/dashboard" replace /> },
    { path: "/login", element: <Login /> },
    {
      path: "/",
      element: <MainLayout />,
      children: [
        { path: "dashboard", element: <Dashboard /> },

        // Ürünler (dropdown altı)
        { path: "urunler/bekleyen", element: <UrunBekleyen /> },
        { path: "urunler/tamamlanan", element: <UrunTamamlanan /> },

        // Diğer sayfalar
        {
          path: "planlama",
          element: (
            <RequireRole allow={["PLANLAMA", "ADMIN"]}>
              <Planlama />
            </RequireRole>
          ),
        },
        {
          path: "urun/yeni",
          element: (
            <RequireRole allow={["PLANLAMA", "ADMIN"]}>
              <NewProduct />
            </RequireRole>
          ),
        },
        {
          path: "urun/planlama/:id",
          element: (
            <RequireRole allow={["PLANLAMA", "ADMIN"]}>
              <ProductDetailPlanlama />
            </RequireRole>
          ),
        },
        {
          path: "arge",
          element: (
            <RequireRole allow={["ARGE", "ADMIN"]}>
              <Arge />
            </RequireRole>
          ),
        },
        {
          path: "urun/arge/:id",
          element: (
            <RequireRole allow={["ARGE", "ADMIN"]}>
              <ArgeDetail />
            </RequireRole>
          ),
        },
        {
          path: "paketleme",
          element: (
            <RequireRole allow={["PAKETLEME", "ADMIN"]}>
              <Paketleme />
            </RequireRole>
          ),
        },
        {
          path: "urun/paketleme/:id",
          element: (
            <RequireRole allow={["PAKETLEME", "ADMIN"]}>
              <PaketlemeDetail />
            </RequireRole>
          ),
        },
        { path: "satis", element: <Satis /> },
      ],
    },
    { path: "*", element: <Navigate to="/dashboard" replace /> },
  ]);
}
