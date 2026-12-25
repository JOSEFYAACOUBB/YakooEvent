import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router";
import App from "./app/App.tsx";
import "./styles/index.css";

// Chargée à part : les visiteurs du site ne téléchargent pas l'administration
const Admin = lazy(() => import("./app/Admin.tsx"));

createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<App />} />
      <Route path="/benyaacoub/*" element={<Suspense fallback={null}><Admin /></Suspense>} />
    </Routes>
  </BrowserRouter>
);
