/** @jsxImportSource ./i18n */
import { useEffect, useState } from "react";
import { Check, CheckCircle2, Pencil, Save, Search, Shield, ShieldCheck, ShieldOff, Trash2, UserCheck, UserPlus, UserX, Users, X } from "lucide-react";
import { toast } from "./i18n/toast";
import { supabase } from "../../supabaseClient";
import { Card, ConfirmDialog, avatarColor, initials } from "./shared";

type UserRole = "Super Admin" | "Admin" | "Éditeur" | "Modérateur" | "Lecteur";

type UserStatus = "Actif" | "Suspendu" | "Inactif";

interface AdminUser {
  id: number; name: string; email: string; phone: string;
  role: UserRole; status: UserStatus; lastLogin: string; createdAt: string; avatar?: string;
}

const roleColors: Record<UserRole, { bg: string; text: string }> = {
  "Super Admin": { bg: "rgba(245,166,35,0.15)", text: "#8F5400" },
  "Admin": { bg: "rgba(27,42,74,0.1)", text: "#1B2A4A" },
  "Éditeur": { bg: "rgba(59,76,116,0.1)", text: "#3B4C74" },
  "Modérateur": { bg: "rgba(108,123,160,0.1)", text: "#56637F" },
  "Lecteur": { bg: "rgba(107,114,128,0.1)", text: "#4B5563" },
};

const NONE = ["Aucun accès à l'administration"];
const rolePermissions: Record<UserRole, string[]> = {
  "Super Admin": ["Toute l'administration", "Gestion de l'équipe"],
  "Admin": ["Toute l'administration", "Voit l'équipe sans la modifier"],
  "Éditeur": NONE, "Modérateur": NONE, "Lecteur": NONE,
};

export default function UsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("Tous");
  const [statusFilter, setStatusFilter] = useState("Tous");
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<AdminUser | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [viewPerms, setViewPerms] = useState<AdminUser | null>(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "", role: "Admin" as UserRole, status: "Actif" as UserStatus });

  const [me, setMe] = useState("");
  useEffect(() => {
    fetchUsers();
    supabase.auth.getUser().then(({ data }) => setMe((data.user?.email ?? "").toLowerCase()));
  }, []);
  const isMe = (u: { email: string }) => u.email.toLowerCase() === me;
  // La base ignore sans erreur une modification non autorisée : on vérifie qu'une ligne a bien changé
  const checked = async (query: PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>) => {
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    if (!data?.length) throw new Error("Seul un Super Admin peut modifier l'équipe.");
  };

  const fetchUsers = async () => {
    try {
      const { data, error } = await supabase.from('admin_users').select('*').order('id', { ascending: true });
      if (error) throw error;
      if (data && data.length > 0) {
        setUsers(data.map((u: any) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          phone: u.phone || "",
          role: u.role as UserRole,
          status: u.status as UserStatus,
          lastLogin: u.last_login || "Jamais",
          createdAt: new Date(u.created_at).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" })
        })));
      } else {
        setUsers([]);
      }
    } catch (e: any) {
      toast.error("Chargement impossible : " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const filtered = users.filter(u => {
    const matchSearch = u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === "Tous" || u.role === roleFilter;
    const matchStatus = statusFilter === "Tous" || u.status === statusFilter;
    return matchSearch && matchRole && matchStatus;
  });

  const statusBg: Record<UserStatus, string> = {
    "Actif": "bg-green-50 text-green-700 border border-green-200",
    "Suspendu": "bg-amber-50 text-amber-700 border border-amber-200",
    "Inactif": "bg-gray-100 text-gray-500 border border-gray-200",
  };

  const openEdit = (u: AdminUser) => {
    setEditUser(u);
    setForm({ name: u.name, email: u.email, phone: u.phone, role: u.role, status: u.status });
    setShowModal(true);
  };
  const openAdd = () => {
    setEditUser(null);
    setForm({ name: "", email: "", phone: "", role: "Admin", status: "Actif" });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.email.trim()) { toast.error("Nom et email requis."); return; }
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone,
        role: form.role,
        status: form.status
      };
      if (editUser) {
        if (isMe(editUser) && (payload.role !== editUser.role || payload.status !== editUser.status || payload.email !== editUser.email)) throw new Error("Vous ne pouvez pas changer votre propre accès.");
        await checked(supabase.from('admin_users').update(payload).eq('id', editUser.id).select('id'));
        toast.success(`Utilisateur "${form.name}" mis à jour !`);
      } else {
        const { error } = await supabase.from('admin_users').insert([payload]);
        if (error) throw error;
        toast.success(`${form.name} ajouté à l'équipe`);
      }
      setShowModal(false);
      fetchUsers();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const toggleStatus = async (id: number) => {
    const u = users.find(x => x.id === id);
    if (!u) return;
    const next: UserStatus = u.status === "Actif" ? "Suspendu" : "Actif";
    try {
      await checked(supabase.from('admin_users').update({ status: next }).eq('id', id).select('id'));
      toast.success(`${u.name} — statut changé en "${next}"`);
      fetchUsers();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const deleteUser = async (id: number) => {
    try {
      await checked(supabase.from('admin_users').delete().eq('id', id).select('id'));
      setConfirmDelete(null);
      toast.success("Utilisateur supprimé.");
      fetchUsers();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const actif = users.filter(u => u.status === "Actif").length;
  const admins = users.filter(u => u.role === "Super Admin" || u.role === "Admin").length;
  const suspended = users.filter(u => u.status === "Suspendu").length;

  return (
    <div className="space-y-5">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Personnes", val: users.length, icon: <Users size={20} />, iconBg: "rgba(27,42,74,0.08)", iconColor: "#1B2A4A" },
          { label: "Administrateurs", val: admins, icon: <ShieldCheck size={20} />, iconBg: "rgba(245,166,35,0.12)", iconColor: "#F5A623" },
          { label: "Actifs", val: actif, icon: <UserCheck size={20} />, iconBg: "rgba(46,139,87,0.1)", iconColor: "#2E8B57" },
          { label: "Suspendus", val: suspended, icon: <UserX size={20} />, iconBg: "rgba(200,50,31,0.1)", iconColor: "#C8321F" },
        ].map(k => (
          <Card key={k.label} className="p-5">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: k.iconBg }}>
                <span style={{ color: k.iconColor }}>{k.icon}</span>
              </div>
            </div>
            <div className="text-2xl font-bold mb-0.5" style={{ color: "#1B2A4A" }}>{k.val}</div>
            <div className="text-xs" style={{ color: "#56637F" }}>{k.label}</div>
          </Card>
        ))}
      </div>

      <p className="card p-4"><b>Ajouter quelqu'un :</b> créez d'abord son compte dans Supabase, Authentication puis Users, puis ajoutez ici la même adresse email.</p>

      {/* Filters + add */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-48">
            <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2" style={{ color: "#56637F" }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Nom ou email"
              className="w-full ps-9 pe-4 py-2 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
          </div>
          <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} className="px-3 py-2 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }}>
            {["Tous", "Super Admin", "Admin", "Éditeur", "Modérateur", "Lecteur"].map(r => <option key={r}>{r}</option>)}
          </select>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-3 py-2 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }}>
            {["Tous", "Actif", "Suspendu", "Inactif"].map(s => <option key={s}>{s}</option>)}
          </select>
          <button onClick={openAdd} className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg text-white ms-auto" style={{ background: "#F5A623", color: "#1B2A4A" }}>
            <UserPlus size={15} /> Ajouter une personne
          </button>
        </div>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm stack">
            <thead>
              <tr style={{ background: "#F8F9FB" }}>
                {["Utilisateur", "Email", "Téléphone", "Rôle", "Statut", "Créé le", "Actions"].map(h => (
                  <th key={h} className="px-4 py-3 text-start text-xs font-semibold whitespace-nowrap" style={{ color: "#56637F" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-sm" style={{ color: "#56637F" }}>Aucun utilisateur trouvé.</td></tr>
              ) : filtered.map(u => (
                <tr key={u.id} className="border-t hover:bg-gray-50 transition-colors" style={{ borderColor: "rgba(27,42,74,0.06)" }}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0" style={{ background: avatarColor(u.name) }}>{initials(u.name)}</div>
                      <div>
                        <div translate="no" className="text-xs font-semibold" style={{ color: "#1B2A4A" }}>{u.name}</div>
                        <div className="text-xs" style={{ color: "#56637F" }}>{isMe(u) ? "Vous" : ""}</div>
                      </div>
                    </div>
                  </td>
                  <td data-label="Email" className="px-4 py-3 text-xs" style={{ color: "#56637F" }}>{u.email}</td>
                  <td data-label="Téléphone" className="px-4 py-3 text-xs whitespace-nowrap" style={{ color: "#56637F" }}>{u.phone}</td>
                  <td data-label="Rôle" className="px-4 py-3">
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold" style={{ background: roleColors[u.role].bg, color: roleColors[u.role].text }}>{u.role}</span>
                  </td>
                  <td data-label="Statut" className="px-4 py-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusBg[u.status]}`}>{u.status}</span>
                  </td>
                  <td data-label="Ajouté le" className="px-4 py-3 text-xs whitespace-nowrap" style={{ color: "#56637F" }}>{u.createdAt}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button onClick={() => setViewPerms(u)} title="Permissions" className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-blue-50 transition-colors"><Shield size={13} style={{ color: "#3B4C74" }} /></button>
                      <button onClick={() => openEdit(u)} title="Modifier" className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-blue-50 transition-colors"><Pencil size={13} style={{ color: "#3B4C74" }} /></button>
                      <button disabled={isMe(u)} onClick={() => toggleStatus(u.id)} title={u.status === "Actif" ? "Suspendre" : "Activer"}
                        className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-amber-50 transition-colors disabled:opacity-30">
                        {u.status === "Actif" ? <ShieldOff size={13} style={{ color: "#C97A08" }} /> : <ShieldCheck size={13} style={{ color: "#2E8B57" }} />}
                      </button>
                      {!isMe(u) && (
                        <button onClick={() => setConfirmDelete(u.id)} title="Supprimer" className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-50 transition-colors"><Trash2 size={13} style={{ color: "#C8321F" }} /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Roles legend */}
      <Card className="p-5">
        <h3 className="font-semibold text-sm mb-4" style={{ color: "#1B2A4A" }}>Ce que chaque rôle permet</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {(Object.entries(rolePermissions) as [UserRole, string[]][]).map(([role, perms]) => (
            <div key={role} className="rounded-xl p-4" style={{ background: "#F8F9FB", border: `1px solid ${roleColors[role].bg}` }}>
              <div className="flex items-center gap-2 mb-3">
                <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: roleColors[role].bg, color: roleColors[role].text }}>{role}</span>
              </div>
              <div className="space-y-1.5">
                {perms.map(p => (
                  <div key={p} className="flex items-center gap-1.5">
                    {perms === NONE ? <X size={13} style={{ color: "#C8321F", flexShrink: 0 }} /> : <Check size={13} style={{ color: "#2E8B57", flexShrink: 0 }} />}
                    <span className="text-xs" style={{ color: "#56637F" }}>{p}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Delete confirm */}
      {confirmDelete !== null && (
        <ConfirmDialog
          message={`Supprimer "${users.find(u => u.id === confirmDelete)?.name}" définitivement ? Cette action est irréversible.`}
          onConfirm={() => deleteUser(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}

      {/* Permissions modal */}
      {viewPerms && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setViewPerms(null)} />
          <div className="relative bg-white rounded-2xl w-full max-w-sm shadow-2xl p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-bold text-base" style={{ color: "#1B2A4A" }}>Permissions — {viewPerms.name}</h2>
              <button onClick={() => setViewPerms(null)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100"><X size={15} style={{ color: "#56637F" }} /></button>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-xl mb-4" style={{ background: "#F8F9FB" }}>
              <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white" style={{ background: avatarColor(viewPerms.name) }}>{initials(viewPerms.name)}</div>
              <div>
                <div className="text-sm font-semibold" style={{ color: "#1B2A4A" }}>{viewPerms.name}</div>
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: roleColors[viewPerms.role].bg, color: roleColors[viewPerms.role].text }}>{viewPerms.role}</span>
              </div>
            </div>
            <div className="space-y-2">
              {rolePermissions[viewPerms.role].map(p => (
                <div key={p} className="flex items-center gap-2.5 p-2.5 rounded-lg" style={{ background: "rgba(46,139,87,0.05)" }}>
                  {rolePermissions[viewPerms.role] === NONE ? <X size={14} style={{ color: "#C8321F", flexShrink: 0 }} /> : <CheckCircle2 size={14} style={{ color: "#2E8B57", flexShrink: 0 }} />}
                  <span className="text-sm" style={{ color: "#1B2A4A" }}>{p}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit modal */}
      {showModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-2xl w-full max-w-md shadow-2xl">
            <div className="px-6 py-5 border-b flex items-center justify-between" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
              <div>
                <h2 className="font-bold text-base" style={{ color: "#1B2A4A" }}>{editUser ? "Modifier l'utilisateur" : "Ajouter une personne"}</h2>
                {!editUser && <p className="text-xs mt-0.5" style={{ color: "#56637F" }}>Un email d'invitation sera envoyé automatiquement</p>}
              </div>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100"><X size={16} style={{ color: "#56637F" }} /></button>
            </div>
            <div className="p-6 space-y-4">
              {/* Avatar preview */}
              {form.name && (
                <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: "#F8F9FB" }}>
                  <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-sm" style={{ background: avatarColor(form.name) }}>{initials(form.name)}</div>
                  <div>
                    <div className="text-sm font-semibold" style={{ color: "#1B2A4A" }}>{form.name}</div>
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: roleColors[form.role].bg, color: roleColors[form.role].text }}>{form.role}</span>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: "#1B2A4A" }}>Nom complet <span style={{ color: "#C8321F" }}>*</span></label>
                  <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="Prénom Nom" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: "#1B2A4A" }}>Email <span style={{ color: "#C8321F" }}>*</span></label>
                  <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="utilisateur@yakoo.tn" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: "#1B2A4A" }}>Téléphone</label>
                  <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="+216 XX XXX XXX" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: "#1B2A4A" }}>Statut</label>
                  <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as UserStatus }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }}>
                    {["Actif", "Suspendu", "Inactif"].map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-2" style={{ color: "#1B2A4A" }}>Rôle</label>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(roleColors) as UserRole[]).filter(r => r !== "Super Admin").map(r => (
                    <button key={r} onClick={() => setForm(f => ({ ...f, role: r }))}
                      className="py-2 px-3 rounded-xl text-xs font-semibold text-start transition-all"
                      style={{ background: form.role === r ? roleColors[r].bg : "#EDF0F5", color: form.role === r ? roleColors[r].text : "#56637F", border: form.role === r ? `1.5px solid ${roleColors[r].text}40` : "1.5px solid transparent" }}>
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              {/* Permissions preview */}
              <div className="rounded-xl p-3" style={{ background: "#F8F9FB" }}>
                <div className="text-xs font-semibold mb-2" style={{ color: "#56637F" }}>Permissions du rôle sélectionné</div>
                <div className="flex flex-wrap gap-1.5">
                  {rolePermissions[form.role].map(p => (
                    <span key={p} className="px-2 py-0.5 rounded-full text-xs" style={{ background: "rgba(27,42,74,0.06)", color: "#1B2A4A" }}>{p}</span>
                  ))}
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t flex gap-3 justify-end" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
              <button onClick={() => setShowModal(false)} className="px-5 py-2.5 text-sm font-medium rounded-lg" style={{ background: "#EDF0F5", color: "#1B2A4A" }}>Annuler</button>
              <button onClick={handleSave} className="px-5 py-2.5 text-sm font-bold rounded-lg text-white flex items-center gap-2" style={{ background: "#1B2A4A" }}>
                <Save size={14} /> {editUser ? "Enregistrer" : "Créer l'utilisateur"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
