import { useEffect, useState } from "react";
import { AlertCircle, CalendarDays, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../../supabaseClient";
import { ConfirmDialog, type TaskPriority, avatarColor, priorityColors, useLang } from "./shared";

type TaskStatus = "À faire" | "En cours" | "Terminé" | "Annulé";

interface Task { id: number; title: string; description?: string; status: TaskStatus; priority: TaskPriority; assignedTo?: string; dueDate?: string; category?: string; createdAt: string; }

const statusStyles: Record<TaskStatus, { bg: string; border: string; header: string }> = {
  "À faire": { bg: "#F8F9FB", border: "rgba(27,42,74,0.1)", header: "#56637F" },
  "En cours": { bg: "rgba(59,76,116,0.03)", border: "rgba(59,76,116,0.2)", header: "#3B4C74" },
  "Terminé": { bg: "rgba(46,139,87,0.03)", border: "rgba(46,139,87,0.2)", header: "#1F6B40" },
  "Annulé": { bg: "rgba(200,50,31,0.03)", border: "rgba(200,50,31,0.2)", header: "#B3261A" },
};

const TASK_COLUMNS: TaskStatus[] = ["À faire", "En cours", "Terminé", "Annulé"];

export default function TasksPage() {
  const { lang } = useLang();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [form, setForm] = useState<Omit<Task, "id" | "createdAt">>({ title: "", description: "", status: "À faire", priority: "Moyenne", assignedTo: "", dueDate: "", category: "" });

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const { data, error } = await supabase.from('tasks').select('*').order('id', { ascending: true });
      if (error) throw error;
      if (data && data.length > 0) {
        setTasks(data.map((t: any) => ({
          id: t.id,
          title: t.title,
          description: t.description || "",
          status: t.status as TaskStatus,
          priority: t.priority as TaskPriority,
          assignedTo: t.assigned_to || "",
          dueDate: t.due_date || "",
          category: t.category || "",
          createdAt: new Date(t.created_at).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" })
        })));
      } else {
        setTasks([]);
      }
    } catch (e: any) {
      toast.error("Chargement impossible : " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const moveTask = async (id: number, newStatus: TaskStatus) => {
    try {
      const { error } = await supabase.from('tasks').update({ status: newStatus }).eq('id', id);
      if (error) throw error;
      toast.success(lang === "ar" ? "تم تحديث المهمة" : `Tâche déplacée vers "${newStatus}"`);
      fetchTasks();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const addTask = async () => {
    if (!form.title.trim()) { toast.error(lang === "ar" ? "العنوان مطلوب" : "Titre requis."); return; }
    try {
      const payload = {
        title: form.title,
        description: form.description,
        status: form.status,
        priority: form.priority,
        assigned_to: form.assignedTo,
        due_date: form.dueDate,
        category: form.category
      };
      const { error } = await supabase.from('tasks').insert([payload]);
      if (error) throw error;
      setShowAdd(false);
      toast.success(lang === "ar" ? "تمت إضافة المهمة!" : "Tâche ajoutée !");
      fetchTasks();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const deleteTask = async (id: number) => {
    try {
      const { error } = await supabase.from('tasks').delete().eq('id', id);
      if (error) throw error;
      setConfirmDelete(null);
      toast.success("Tâche supprimée.");
      fetchTasks();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const isOverdue = (t: Task) => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== "Terminé" && t.status !== "Annulé";
  const nextStatus: Record<TaskStatus, TaskStatus | null> = { "À faire": "En cours", "En cours": "Terminé", "Terminé": null, "Annulé": null };
  return (
    <div className="space-y-4" style={{ direction: lang === "ar" ? "rtl" : "ltr" }}>
      <div className="flex items-center justify-between">
        <div className="flex gap-3 flex-wrap">
          {TASK_COLUMNS.map(col => (
            <div key={col} className="flex items-center gap-1.5 text-xs font-medium">
              <div className="w-2 h-2 rounded-full" style={{ background: col === "À faire" ? "#56637F" : col === "En cours" ? "#3B4C74" : col === "Terminé" ? "#2E8B57" : "#C8321F" }} />
              <span style={{ color: "#56637F" }}>{col} ({tasks.filter(t => t.status === col).length})</span>
            </div>
          ))}
        </div>
        <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg text-white" style={{ background: "#1B2A4A" }}>
          <Plus size={15} /> {lang === "ar" ? "مهمة جديدة" : "Nouvelle tâche"}
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
        {TASK_COLUMNS.map(col => (
          <div key={col} className="rounded-2xl overflow-hidden" style={{ background: statusStyles[col].bg, border: `1.5px solid ${statusStyles[col].border}` }}>
            <div className="px-4 py-3 flex items-center justify-between" style={{ borderBottom: `1.5px solid ${statusStyles[col].border}` }}>
              <span className="text-xs font-bold uppercase tracking-wide" style={{ color: statusStyles[col].header }}>{col}</span>
              <span className="w-5 h-5 rounded-full text-xs font-bold flex items-center justify-center text-white" style={{ background: statusStyles[col].header }}>{tasks.filter(t => t.status === col).length}</span>
            </div>
            <div className="p-2 space-y-2 min-h-24">
              {tasks.filter(t => t.status === col).map(task => (
                <div key={task.id} className="bg-white rounded-xl p-3 shadow-sm hover:shadow-md transition-shadow" style={{ border: isOverdue(task) ? "1.5px solid #C8321F" : "1.5px solid rgba(27,42,74,0.06)" }}>
                  {isOverdue(task) && <div className="text-xs font-semibold mb-1.5 flex items-center gap-1" style={{ color: "#C8321F" }}><AlertCircle size={10} />En retard</div>}
                  <div className="text-xs font-semibold mb-1.5 leading-tight" style={{ color: "#1B2A4A" }}>{task.title}</div>
                  {task.description && <p className="text-xs mb-2 line-clamp-2" style={{ color: "#56637F" }}>{task.description}</p>}
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    <span className="px-1.5 py-0.5 rounded-full text-xs font-medium" style={{ background: priorityColors[task.priority].bg, color: priorityColors[task.priority].text }}>{task.priority}</span>
                    {task.category && <span className="px-1.5 py-0.5 rounded-full text-xs" style={{ background: "rgba(27,42,74,0.06)", color: "#56637F" }}>{task.category}</span>}
                  </div>
                  {task.assignedTo && <div className="flex items-center gap-1.5 text-xs mb-2" style={{ color: "#56637F" }}><div className="w-4 h-4 rounded-full flex items-center justify-center text-white font-bold" style={{ background: avatarColor(task.assignedTo), fontSize: 8 }}>{task.assignedTo[0]}</div>{task.assignedTo}</div>}
                  {task.dueDate && <div className="flex items-center gap-1 text-xs mb-2" style={{ color: isOverdue(task) ? "#C8321F" : "#56637F" }}><CalendarDays size={10} />{task.dueDate}</div>}
                  <div className="flex gap-1 mt-2 pt-2 border-t" style={{ borderColor: "rgba(27,42,74,0.06)" }}>
                    {nextStatus[col] && <button onClick={() => moveTask(task.id, nextStatus[col]!)} className="flex-1 py-1 text-xs font-semibold rounded-lg" style={{ background: "rgba(27,42,74,0.06)", color: "#1B2A4A" }}>→ {nextStatus[col]}</button>}
                    <button onClick={() => setConfirmDelete(task.id)} className="w-6 h-6 rounded-lg flex items-center justify-center hover:bg-red-50"><Trash2 size={10} style={{ color: "#C8321F" }} /></button>
                  </div>
                </div>
              ))}
              {tasks.filter(t => t.status === col).length === 0 && (
                <div className="text-center py-6 text-xs" style={{ color: "#69758F" }}>Aucune tâche</div>
              )}
            </div>
          </div>
        ))}
      </div>
      {confirmDelete !== null && <ConfirmDialog message="Supprimer cette tâche ?" onConfirm={() => deleteTask(confirmDelete!)} onCancel={() => setConfirmDelete(null)} />}
      {showAdd && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowAdd(false)} />
          <div className="relative bg-white rounded-2xl w-full max-w-md shadow-2xl p-6" style={{ direction: lang === "ar" ? "rtl" : "ltr" }}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-bold" style={{ color: "#1B2A4A" }}>Nouvelle tâche</h2>
              <button onClick={() => setShowAdd(false)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100"><X size={15} style={{ color: "#56637F" }} /></button>
            </div>
            <div className="space-y-3">
              <div><label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Titre *</label><input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
              <div><label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Description</label><textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none resize-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Priorité</label><select value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value as TaskPriority }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }}>{["Haute", "Moyenne", "Basse"].map(p => <option key={p}>{p}</option>)}</select></div>
                <div><label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Statut</label><select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as TaskStatus }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }}>{TASK_COLUMNS.map(s => <option key={s}>{s}</option>)}</select></div>
                <div><label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Assigné à</label><input value={form.assignedTo} onChange={e => setForm(f => ({ ...f, assignedTo: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
                <div><label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Échéance</label><input type="date" value={form.dueDate} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
              </div>
              <div><label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Catégorie</label><input value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="Ex: Marketing, Maintenance..." style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setShowAdd(false)} className="flex-1 py-2.5 text-sm font-medium rounded-lg" style={{ background: "#EDF0F5", color: "#1B2A4A" }}>Annuler</button>
              <button onClick={addTask} className="flex-1 py-2.5 text-sm font-bold rounded-lg text-white" style={{ background: "#1B2A4A" }}>Créer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
