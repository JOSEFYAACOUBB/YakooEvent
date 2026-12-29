/** @jsxImportSource ./admin/i18n */
import "../styles/type.css";
import "../styles/admin.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Toaster } from "sonner";
import { toast } from "./admin/i18n/toast";
import { adminLang, setAdminLang, tr } from "./admin/i18n";
import { supabase } from "../supabaseClient";
import MessagesPage from "./admin/MessagesPage";
import SettingsPage from "./admin/SettingsPage";
import StatsPage from "./admin/StatsPage";
import ActivitiesPage from "./admin/ActivitiesPage";
import BookingOptionsPage from "./admin/BookingOptionsPage";
import CalendarPage from "./admin/CalendarPage";
import ContactsPage from "./admin/ContactsPage";
import ContentPage from "./admin/ContentPage";
import DashboardPage from "./admin/DashboardPage";
import FAQPage from "./admin/FAQPage";
import FinancesPage from "./admin/FinancesPage";
import GalleryPage from "./admin/GalleryPage";
import Header from "./admin/Header";
import LoginPage from "./admin/LoginPage";
import LoyaltyPage from "./admin/LoyaltyPage";
import MaterielsPage from "./admin/MaterielsPage";
import PacksPage from "./admin/PacksPage";
import PlaceholderPage from "./admin/PlaceholderPage";
import ReservationsPage from "./admin/ReservationsPage";
import ReviewsPage from "./admin/ReviewsPage";
import ServicesPage from "./admin/ServicesPage";
import Sidebar, { SectionTabs } from "./admin/Sidebar";
import Finder from "./admin/Finder";
import SocialPage from "./admin/SocialPage";
import SponsorsPage from "./admin/SponsorsPage";
import TasksPage from "./admin/TasksPage";
import TicketsPage from "./admin/TicketsPage";
import UsersPage from "./admin/UsersPage";
import { ConfirmHost, confirmAction, type Lang, LanguageContext, type Page, type Reservation, type ReservationInput, pageTitles, toReservation, toRow, useLang } from "./admin/shared";

function AppInner() {
  const { lang } = useLang();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  // Reprendre la session après un rafraîchissement, et suivre la déconnexion
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session) {
        const { data: allowed } = await supabase.rpc("is_admin");
        setIsLoggedIn(allowed === true);
      }
    }).finally(() => setCheckingSession(false));
    const { data: listener } = supabase.auth.onAuthStateChange(event => {
      if (event === "SIGNED_OUT") setIsLoggedIn(false);
    });
    return () => listener.subscription.unsubscribe();
  }, []);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [unread, setUnread] = useState(0);
  const [pendingReviews, setPendingReviews] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [version, setVersion] = useState(0);
  const known = useRef<Set<string> | null>(null);

  // La page est dans l'adresse : /benyaacoub/reservations/ID. Actualiser ou « Précédent » ne fait rien perdre.
  const navigate = useNavigate(), location = useLocation();
  const [, section = "", id = null] = decodeURIComponent(location.pathname).replace(/^\/benyaacoub/, "").split("/");
  const page: Page = section in pageTitles ? section as Page : "dashboard";
  const setPage = (p: Page, part?: string) => { navigate(`/benyaacoub/${p}${part ? "/" + encodeURIComponent(part) : ""}`); window.scrollTo(0, 0); };
  const openReservation = (r: string | null) => navigate(`/benyaacoub/reservations${r ? "/" + encodeURIComponent(r) : ""}`);

  const load = useCallback(async (quiet = false) => {
    const [res, msg, rev] = await Promise.all([
      supabase.from("reservations").select("*").order("created_at", { ascending: false }),
      supabase.from("contacts").select("id").eq("status", "unread"),
      supabase.from("reviews").select("id").eq("status", "En attente"),
    ]);
    if (res.error) { if (!quiet) toast.error("Chargement impossible : " + res.error.message); return; }
    const list = (res.data ?? []).map(toReservation);
    const fresh = known.current ? list.filter(r => !known.current!.has(r.id) && r.status === "En attente") : [];
    if (fresh.length) toast.info(fresh.length > 1 ? `${fresh.length} nouvelles réservations` : `Nouvelle réservation : ${fresh[0].client}`);
    known.current = new Set(list.map(r => r.id));
    setReservations(list);
    if (msg.data) setUnread(msg.data.length);
    if (rev.data) setPendingReviews(rev.data.length);
  }, []);

  // Les nouvelles demandes arrivent seules : chaque minute, et au retour sur l'onglet
  useEffect(() => {
    if (!isLoggedIn) return;
    load();
    const tick = () => { if (!document.hidden) load(true); };
    const timer = setInterval(tick, 60_000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", tick); };
  }, [isLoggedIn, load]);
  // Un message lu ou un avis publié met les compteurs à jour en changeant de page
  useEffect(() => { if (isLoggedIn && known.current) load(true); }, [page]);

  // Échap ferme la fenêtre du dessus
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const layers = document.querySelectorAll<HTMLElement>(".adm .fixed.inset-0 > .absolute.inset-0, .adm [data-close]");
      const top = [...layers].sort((a, b) => Number(getComputedStyle(a.parentElement!).zIndex) - Number(getComputedStyle(b.parentElement!).zIndex)).pop();
      if (top) top.click(); else setIsSidebarOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const refresh = async () => { setRefreshing(true); await load(); setVersion(v => v + 1); setRefreshing(false); };

  const handleLogout = async () => {
    // "local" : ferme la session de cet appareil, même hors connexion
    await supabase.auth.signOut({ scope: "local" });
    setIsLoggedIn(false);
    setReservations([]);
    known.current = null;
    navigate("/benyaacoub");
    toast.success("Vous êtes déconnecté.");
  };

  const updateReservation = async (rid: string, fields: Partial<ReservationInput>) => {
    const old = reservations.find(r => r.id === rid);
    const next = old && { ...old, ...fields };
    // Prévenir avant de dépasser la limite de personnes par jour
    if (old && next && next.status === "Confirmée" && !next.rentalOnly && (old.status !== next.status || old.day !== next.day || old.persons < next.persons)) {
      const { data: setting } = await supabase.from("site_content").select("content_value").eq("key_name", "max_people_per_day");
      const limit = Number(setting?.[0]?.content_value) || 0;
      const total = next.persons + reservations.filter(r => r.id !== rid && r.day === next.day && r.status === "Confirmée" && !r.rentalOnly).reduce((n, r) => n + r.persons, 0);
      if (limit && total > limit && !await confirmAction(`Il y aurait ${total} personnes le ${next.day.split("-").reverse().join("/")}, pour une limite de ${limit}. Confirmer quand même ?`, "Confirmer")) return false;
    }
    const { data, error } = await supabase.from("reservations").update(toRow(fields)).eq("id", rid).select();
    if (error && /cancel_reason/.test(error.message)) { toast.error("Annulation non enregistrée : lancez d'abord email_design.sql dans Supabase."); return false; }
    if (error || !data?.length) { toast.error("Modification non enregistrée : " + (error?.message ?? "réservation introuvable ou accès refusé.")); return false; }
    setReservations(prev => prev.map(r => r.id === rid ? toReservation(data[0]) : r));
    toast.success(Object.keys(fields).length === 1 && fields.status ? `Réservation : ${fields.status.toLowerCase()}` : "Réservation enregistrée");
    return true;
  };
  const deleteReservation = async (rid: string) => {
    const { error } = await supabase.from("reservations").delete().eq("id", rid);
    if (error) { toast.error("Suppression impossible : " + error.message); return false; }
    setReservations(prev => prev.filter(r => r.id !== rid));
    toast.success("Réservation supprimée");
    return true;
  };
  const addReservation = async (r: ReservationInput) => {
    const { internalNote, ...rest } = r;
    const { data, error } = await supabase.from("reservations").insert([toRow(internalNote ? r : rest)]).select().single();
    if (error || !data) { toast.error("Création impossible : " + (error?.message ?? "")); return false; }
    known.current?.add(String(data.id));
    setReservations(prev => [toReservation(data), ...prev]);
    toast.success("Réservation créée");
    return true;
  };

  if (checkingSession) return null;

  if (!isLoggedIn) {
    return (
      <div className="adm" dir={lang === "ar" ? "rtl" : "ltr"}>
        <Toaster position={lang === "ar" ? "bottom-left" : "bottom-right"} dir={lang === "ar" ? "rtl" : "ltr"} richColors containerAriaLabel={tr("Notifications")} />
        <LoginPage onLogin={() => setIsLoggedIn(true)} />
      </div>
    );
  }

  const renderPage = () => {
    switch (page) {
      case "dashboard": return <DashboardPage reservations={reservations} unread={unread} pendingReviews={pendingReviews} onNavigate={setPage} onOpen={openReservation} onConfirm={rid => updateReservation(rid, { status: "Confirmée" })} />;
      case "reservations": return <ReservationsPage reservations={reservations} openId={id} onOpen={openReservation} onDelete={deleteReservation} onAdd={addReservation} onUpdate={updateReservation} />;
      case "finances": return <FinancesPage key={location.key} adding={id === "depense"} />;
      case "activities": return <ActivitiesPage />;
      case "packs": return <PacksPage />;
      case "gallery": return <GalleryPage />;
      case "booking": return <BookingOptionsPage />;
      case "reviews": return <ReviewsPage />;
      case "faq": return <FAQPage />;
      case "content": return <ContentPage part={id} />;
      case "sponsors": return <SponsorsPage />;
      case "calendar": return <CalendarPage reservations={reservations} onOpenReservation={openReservation} />;
      case "tasks": return <TasksPage />;
      case "tickets": return <TicketsPage />;
      case "loyalty": return <LoyaltyPage />;
      case "services": return <ServicesPage />;
      case "social": return <SocialPage />;
      case "messages": return <MessagesPage />;
      case "stats": return <StatsPage reservations={reservations} />;
      case "users": return <UsersPage />;
      case "settings": return <SettingsPage onLogout={handleLogout} />;
      case "contacts": return <ContactsPage />;
      case "materiel": return <MaterielsPage />;
      default: return <PlaceholderPage title={pageTitles[page]} />;
    }
  };

  const counts = { reservations: reservations.filter(r => r.status === "En attente").length, messages: unread, reviews: pendingReviews };
  return (
    <div className="adm" dir={lang === "ar" ? "rtl" : "ltr"}>
      <Toaster position={lang === "ar" ? "bottom-left" : "bottom-right"} dir={lang === "ar" ? "rtl" : "ltr"} richColors containerAriaLabel={tr("Notifications")} />
      <Sidebar activePage={page} counts={counts}
        onNavigate={p => setPage(p)} onLogout={handleLogout} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
      <div className="adm-body">
        <Header page={page} refreshing={refreshing} onRefresh={refresh} onToggleSidebar={() => setIsSidebarOpen(true)}>
          <Finder reservations={reservations} onNavigate={setPage} onOpen={openReservation} />
        </Header>
        <SectionTabs page={page} counts={counts} onNavigate={p => setPage(p)} />
        <main className="adm-main" key={version}>{renderPage()}</main>
      </div>
      <ConfirmHost />
    </div>
  );
}

export default function Admin() {
  const [lang, set] = useState<Lang>(adminLang);
  const setLang = (next: Lang) => { setAdminLang(next); set(next); };
  return (
    <LanguageContext.Provider value={{ lang, setLang, tr }}>
      <AppInner />
    </LanguageContext.Provider>
  );
}
