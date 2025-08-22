import { Suspense } from "react";
import Router from "./routes.jsx";

export default function App() {
  return (
    <Suspense fallback={<div>Yükleniyor…</div>}>
      <Router />
    </Suspense>
  );
}
