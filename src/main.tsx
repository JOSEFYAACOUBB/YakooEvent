import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Routes, Route } from "react-router";
import App from "./app/App.tsx";
import "./styles/index.css";

// Chargée à part : les visiteurs du site ne téléchargent pas l'administration
const Admin = lazy(() => import("./app/Admin.tsx"));

// Pages secondaires : téléchargées seulement quand on les ouvre
const GroupPage = lazy(() => import("./app/site/GroupPage.tsx"));
const PreparePage = lazy(() => import("./app/site/PreparePage.tsx"));
const MealsPage = lazy(() => import("./app/site/MealsPage.tsx"));
const TrackPage = lazy(() => import("./app/site/TrackPage.tsx"));
const LegalPage = lazy(() => import("./app/site/LegalPage.tsx"));

createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <Suspense fallback={null}>
    <Routes>
      <Route path="/" element={<App />} />
      <Route path="/entreprises" element={<GroupPage key="company" kind="company" />} />
      <Route path="/ecoles" element={<GroupPage key="school" kind="school" />} />
      <Route path="/preparer" element={<PreparePage />} />
      <Route path="/repas" element={<MealsPage />} />
      <Route path="/suivi" element={<TrackPage />} />
      <Route path="/mentions-legales" element={<LegalPage id="mentions" />} />
      <Route path="/confidentialite" element={<LegalPage id="privacy" />} />
      <Route path="/cgv" element={<LegalPage id="terms" />} />
      <Route path="*" element={<Navigate to="/" replace />} />
      <Route path="/benyaacoub/*" element={<Admin />} />
    </Routes>
    </Suspense>
  </BrowserRouter>
);
