/** @jsxImportSource ./i18n */
import { useEffect, useState } from "react";
import { ChevronLeft as ChevLeft, ChevronRight as ChevRight, Clock as ClockIcon, MapPin, Pencil, Plus, X } from "lucide-react";
import { toast } from "./i18n/toast";
import { supabase } from "../../supabaseClient";
import { Card, type Reservation, confirmAction, isoDay, useLang } from "./shared";

interface CalEvent { id: number; bookingId?: string; title: string; date: string; type: "reservation" | "task" | "event" | "reminder"; color: string; time?: string; persons?: number; location?: string; status?: "En attente" | "Confirmé" | "Annulé"; assignedMaterials?: { materialId: number; name: string; qty: number }[]; }

const MONTHS_FR = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];

const MONTHS_AR = ["جانفي", "فيفري", "مارس", "أفريل", "ماي", "جوان", "جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

const DAYS_FR = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

const DAYS_AR = ["إث", "ثل", "أر", "خم", "جم", "سب", "أح"];

export default function CalendarPage({ reservations, onOpenReservation }: { reservations: Reservation[]; onOpenReservation: (id: string) => void }) {
  const { lang } = useLang();
  const typeColors: Record<CalEvent["type"], string> = { reservation: "#C97A08", task: "#C8321F", event: "#3B4C74", reminder: "#1F6B40" };
  const MONTHS = lang === "ar" ? MONTHS_AR : MONTHS_FR;
  const DAYS = lang === "ar" ? DAYS_AR : DAYS_FR;
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [saved, setEvents] = useState<CalEvent[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [selectedDay, setSelectedDay] = useState<string | null>(isoDay(today));
  const [showAdd, setShowAdd] = useState(false);
  const [newEvent, setNewEvent] = useState({ title: "", type: "event" as CalEvent["type"], time: "09:00" });
  const [editingEvent, setEditingEvent] = useState<CalEvent | null>(null);
  const [eventLocation, setEventLocation] = useState("");
  const [eventPersons, setEventPersons] = useState(0);
  const [eventStatus, setEventStatus] = useState<"En attente" | "Confirmé" | "Annulé">("Confirmé");
  const [assignedMats, setAssignedMats] = useState<{ materialId: number; name: string; qty: number }[]>([]);

  // Les réservations du site s'affichent avec les événements ; elles se modifient dans leur fiche
  const events: CalEvent[] = [
    ...reservations.filter(r => r.status !== "Annulée").map((r, i): CalEvent => ({
      id: -1 - i, bookingId: r.id, title: r.client + (r.activity ? `, ${r.activity}` : ""), date: r.day, type: "reservation", color: "#C97A08",
      persons: r.persons, status: r.status === "Confirmée" ? "Confirmé" : "En attente",
    })),
    ...saved,
  ];

  useEffect(() => { fetchEvents(); }, []);

  const fetchEvents = async () => {
    setLoadingEvents(true);
    try {
      const { data, error } = await supabase.from('events').select('*').order('date', { ascending: true });
      if (error) throw error;
      if (data && data.length > 0) {
        const formatted: CalEvent[] = data.map((e: any) => ({
          id: e.id,
          title: e.title,
          date: e.date,
          type: e.type as CalEvent["type"],
          color: typeColors[e.type as CalEvent["type"]] ?? "#3B4C74",
          time: e.time || undefined,
          persons: e.persons || undefined,
          location: e.location || undefined,
          status: e.status || undefined,
          assignedMaterials: e.assigned_materials || [],
        }));
        setEvents(formatted);
      } else {
        setEvents([]);
      }
    } catch (err: any) {
      toast.error("Erreur chargement calendrier: " + err.message);
    } finally {
      setLoadingEvents(false);
    }
  };

  const openAddModal = () => {
    setEditingEvent(null);
    setNewEvent({ title: "", type: "event", time: "09:00" });
    setEventLocation("");
    setEventPersons(0);
    setEventStatus("Confirmé");
    setAssignedMats([]);
    setShowAdd(true);
  };

  const openEditModal = (ev: CalEvent) => {
    setEditingEvent(ev);
    setNewEvent({ title: ev.title, type: ev.type, time: ev.time || "09:00" });
    setEventLocation(ev.location || "");
    setEventPersons(ev.persons || 0);
    setEventStatus(ev.status || "Confirmé");
    setAssignedMats(ev.assignedMaterials || []);
    setShowAdd(true);
  };
  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const offset = (firstDay + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const prevMonth = () => { if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); } else setViewMonth(m => m - 1); };
  const nextMonth = () => { if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); } else setViewMonth(m => m + 1); };
  const getKey = (d: number) => `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const typeLabels = { reservation: lang === "ar" ? "حجز" : "Réservation", task: lang === "ar" ? "مهمة" : "Tâche", event: lang === "ar" ? "حدث" : "Événement", reminder: lang === "ar" ? "تذكير" : "Rappel" };

  const addEvent = async () => {
    if (!newEvent.title.trim()) { toast.error("Donnez un titre à l'événement."); return; }
    if (!selectedDay) return;
    const payload: any = {
      title: newEvent.title,
      date: selectedDay,
      type: newEvent.type,
      color: typeColors[newEvent.type],
      time: newEvent.time,
      persons: eventPersons || null,
      location: eventLocation || null,
      status: eventStatus,
      assigned_materials: assignedMats,
    };
    try {
      if (editingEvent) {
        const { error } = await supabase.from('events').update(payload).eq('id', editingEvent.id);
        if (error) throw error;
        toast.success(lang === "ar" ? "تم تحديث الحدث!" : "Événement mis à jour !");
      } else {
        const { error } = await supabase.from('events').insert([payload]);
        if (error) throw error;
        toast.success(lang === "ar" ? "تم إضافة الحدث!" : "Événement ajouté !");
      }
      setShowAdd(false);
      setNewEvent({ title: "", type: "event", time: "09:00" });
      fetchEvents();
    } catch (err: any) {
      toast.error("Erreur: " + err.message);
    }
  };
  const dayEvents = selectedDay ? events.filter(e => e.date === selectedDay) : [];
  return (
    <div className="space-y-4" style={{ direction: lang === "ar" ? "rtl" : "ltr" }}>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Calendar */}
        <Card className="lg:col-span-3 p-5">
          <div className="flex items-center justify-between mb-5">
            <button onClick={prevMonth} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100"><ChevLeft size={16} style={{ color: "#1B2A4A" }} /></button>
            <h2 className="font-bold text-base" style={{ color: "#1B2A4A" }}>{MONTHS[viewMonth]} {viewYear}</h2>
            <button onClick={nextMonth} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100"><ChevRight size={16} style={{ color: "#1B2A4A" }} /></button>
          </div>
          <div className="grid grid-cols-7 mb-2">
            {DAYS.map(d => <div key={d} className="text-center text-xs font-bold py-2" style={{ color: "#56637F" }}>{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: offset }).map((_, i) => <div key={`e${i}`} />)}
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
              const key = getKey(day);
              const dayEvts = events.filter(e => e.date === key);
              const isToday = key === `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
              const isSelected = key === selectedDay;
              return (
                <div key={day} role="button" tabIndex={0} onKeyDown={e => { if (e.key === "Enter") setSelectedDay(key); }} onClick={() => setSelectedDay(key)}
                  className="min-h-[72px] rounded-xl p-1.5 cursor-pointer transition-all"
                  style={{ background: isSelected ? "rgba(27,42,74,0.06)" : isToday ? "rgba(245,166,35,0.06)" : "transparent", border: isSelected ? "2px solid #1B2A4A" : isToday ? "2px solid #F5A623" : "2px solid transparent" }}>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold mb-1 ${isToday ? "text-white" : ""}`}
                    style={{ background: isToday ? "#F5A623" : "transparent", color: isToday ? "#1B2A4A" : "#1B2A4A" }}>{day}</div>
                  <div className="space-y-0.5">
                    {dayEvts.slice(0, 2).map(e => (
                      <div key={e.id} className="text-xs px-1.5 py-0.5 rounded font-medium truncate evt" style={{ background: e.color + "22", color: e.color, fontSize: 12 }}>{e.title}</div>
                    ))}
                    {dayEvts.length > 2 && <div className="text-xs font-bold" style={{ color: "#56637F", fontSize: 12 }}>+{dayEvts.length - 2}</div>}
                  </div>
                </div>
              );
            })}
          </div>
          {/* Legend */}
          <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
            {Object.entries(typeColors).map(([type, color]) => (
              <div key={type} className="flex items-center gap-1.5 text-xs" style={{ color: "#56637F" }}>
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />{typeLabels[type as CalEvent["type"]]}
              </div>
            ))}
          </div>
        </Card>
        {/* Day panel */}
        <div className="space-y-4">
          <Card className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm" style={{ color: "#1B2A4A" }}>
                {selectedDay ? new Date(selectedDay + "T12:00:00").toLocaleDateString(lang === "ar" ? "ar-TN" : "fr-FR", { weekday: "long", day: "numeric", month: "long" }) : (lang === "ar" ? "اختر يومًا" : "Sélectionnez un jour")}
              </h3>
              {selectedDay && <button aria-label="Ajouter un événement" onClick={openAddModal} className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "#F5A623" }}><Plus size={13} style={{ color: "#1B2A4A" }} /></button>}
            </div>
            {!selectedDay ? (
              <p className="text-xs text-center py-4" style={{ color: "#69758F" }}>{lang === "ar" ? "انقر على يوم لرؤية الأحداث" : "Cliquez sur un jour pour voir les événements"}</p>
            ) : dayEvents.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-xs mb-3" style={{ color: "#69758F" }}>{lang === "ar" ? "لا توجد أحداث" : "Aucun événement"}</p>
                <button onClick={openAddModal} className="text-xs font-semibold px-3 py-1.5 rounded-lg" style={{ background: "rgba(245,166,35,0.1)", color: "#8F5400" }}>
                  {lang === "ar" ? "+ إضافة" : "+ Ajouter"}
                </button>
              </div>
            ) : dayEvents.map(ev => (
              <div key={ev.id} className="flex flex-col gap-2 p-3 rounded-xl mb-2 hover:opacity-95 transition-opacity" style={{ background: ev.color + "12", border: "1px solid " + ev.color + "30" }}>
                <div className="flex items-start gap-2.5">
                  <div className="w-1.5 h-6 rounded-full flex-shrink-0 mt-0.5" style={{ background: ev.color }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold truncate" style={{ color: "#1B2A4A" }}>{ev.title}</div>
                    {(ev.time || ev.persons) && (
                      <div className="text-[11px] mt-0.5 flex items-center gap-1" style={{ color: "#56637F" }}>
                        {ev.time && <><ClockIcon size={12} />{ev.time}</>}
                        {ev.persons ? `${ev.time ? ", " : ""}${ev.persons} pers.` : ""}
                      </div>
                    )}
                  </div>
                  {ev.bookingId ? <button className="a-btn a-btn-line btn-sm" onClick={() => onOpenReservation(ev.bookingId!)}>Ouvrir</button> : (
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button onClick={() => openEditModal(ev)} aria-label="Modifier" className="w-5 h-5 rounded flex items-center justify-center hover:bg-blue-50 ">
                      <Pencil size={14} />
                    </button>
                    <button aria-label="Supprimer" onClick={async () => {
                      if (!await confirmAction(`Supprimer « ${ev.title} » du calendrier ?`)) return;
                      try {
                        const { error } = await supabase.from('events').delete().eq('id', ev.id);
                        if (error) throw error;
                        toast.success("Événement supprimé.");
                        fetchEvents();
                      } catch (err: any) {
                        toast.error("Erreur: " + err.message);
                      }
                    }} className="w-5 h-5 rounded flex items-center justify-center hover:bg-red-50 ">
                      <X size={14} />
                    </button>
                  </div>
                  )}
                </div>
                
                {/* Event Location */}
                {ev.location && (
                  <div className="text-[10px] font-medium flex items-center gap-1 ps-4" style={{ color: "#56637F" }}>
                    <MapPin size={10} /> {ev.location}
                  </div>
                )}
                
                {/* Event Status */}
                {ev.status && (
                  <div className="ps-4">
                    <span className={"text-[9px] font-bold px-1.5 py-0.5 rounded-full " + (
                      ev.status === "Confirmé" ? "bg-green-50 text-green-700 border border-green-200" :
                      ev.status === "En attente" ? "bg-amber-50 text-amber-700 border border-amber-200" :
                      "bg-red-50 text-red-700 border border-red-200"
                    )}>
                      {ev.status}
                    </span>
                  </div>
                )}

                {/* Assigned Materials */}
                {ev.assignedMaterials && ev.assignedMaterials.length > 0 && (
                  <div className="ps-4 mt-1 border-t pt-1" style={{ borderColor: "rgba(27,42,74,0.06)" }}>
                    <div className="text-[9px] font-bold uppercase tracking-wider mb-1" style={{ color: "#56637F" }}>
                      Matériels assignés:
                    </div>
                    <div className="space-y-0.5">
                      {ev.assignedMaterials.map((m, idx) => (
                        <div key={idx} className="text-[9px] font-semibold flex items-center gap-1" style={{ color: "#1B2A4A" }}>
                          {m.name} ({m.qty})
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </Card>
          {/* Stats */}
          <Card className="p-4">
            <h3 className="font-semibold text-xs mb-3" style={{ color: "#56637F" }}>Ce mois</h3>
            {Object.entries(typeColors).map(([type, color]) => {
              const count = events.filter(e => e.date.startsWith(`${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`)).filter(e => e.type === type).length;
              return (
                <div key={type} className="flex items-center justify-between py-1.5">
                  <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full" style={{ background: color }} /><span className="text-xs" style={{ color: "#56637F" }}>{typeLabels[type as CalEvent["type"]]}</span></div>
                  <span className="text-xs font-bold" style={{ color: "#1B2A4A" }}>{count}</span>
                </div>
              );
            })}
          </Card>
        </div>
      </div>
      {/* Add / Edit event modal */}
      {showAdd && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowAdd(false)} />
          <div className="relative bg-white rounded-2xl w-full max-w-sm shadow-2xl p-6" style={{ direction: lang === "ar" ? "rtl" : "ltr" }}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-bold" style={{ color: "#1B2A4A" }}>
                {editingEvent ? (lang === "ar" ? "تعديل الحدث" : "Modifier l'événement") : (lang === "ar" ? "إضافة حدث" : "Ajouter un événement")}
              </h2>
              <button onClick={() => setShowAdd(false)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100"><X size={15} style={{ color: "#56637F" }} /></button>
            </div>
            <div className="space-y-3">
              <input value={newEvent.title} onChange={e => setNewEvent(f => ({ ...f, title: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder={lang === "ar" ? "عنوان الحدث" : "Titre de l'événement"} style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
              <select value={newEvent.type} onChange={e => setNewEvent(f => ({ ...f, type: e.target.value as CalEvent["type"] }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }}>
                {Object.entries(typeLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
              <input type="time" value={newEvent.time} onChange={e => setNewEvent(f => ({ ...f, time: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
              <input value={eventLocation} onChange={e => setEventLocation(e.target.value)} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder={lang === "ar" ? "الموقع (اختياري)" : "Lieu (optionnel)"} style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
              <input type="number" min={0} value={eventPersons || ""} onChange={e => setEventPersons(Number(e.target.value))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder={lang === "ar" ? "عدد المشاركين" : "Nombre de participants"} style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
              <select value={eventStatus} onChange={e => setEventStatus(e.target.value as any)} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }}>
                <option value="Confirmé">{lang === "ar" ? "مؤكد" : "Confirmé"}</option>
                <option value="En attente">{lang === "ar" ? "قيد الانتظار" : "En attente"}</option>
                <option value="Annulé">{lang === "ar" ? "ملغى" : "Annulé"}</option>
              </select>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setShowAdd(false)} className="flex-1 py-2.5 text-sm font-medium rounded-lg" style={{ background: "#EDF0F5", color: "#1B2A4A" }}>{lang === "ar" ? "إلغاء" : "Annuler"}</button>
              <button onClick={addEvent} className="flex-1 py-2.5 text-sm font-bold rounded-lg text-white" style={{ background: "#F5A623", color: "#1B2A4A" }}>
                {editingEvent ? (lang === "ar" ? "حفظ" : "Enregistrer") : (lang === "ar" ? "إضافة" : "Ajouter")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
