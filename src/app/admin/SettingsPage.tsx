/** @jsxImportSource ./i18n */
import { useEffect, useState } from "react";
import { toast } from "./i18n/toast";
import { transferOldImages } from "../../lib/images";
import { supabase } from "../../supabaseClient";
import { Card } from "./shared";

const inputStyle = { background: "#EDF0F5", border: "none", color: "#1B2A4A" };

export default function SettingsPage({ onLogout }: { onLogout: () => void }) {
  const [email, setEmail] = useState("");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? ""));
  }, []);

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next.length < 10) { toast.error("Le nouveau mot de passe doit faire au moins 10 caractères."); return; }
    if (next !== confirm) { toast.error("Les deux mots de passe ne correspondent pas."); return; }
    setSaving(true);
    try {
      const { error: wrong } = await supabase.auth.signInWithPassword({ email, password: current });
      if (wrong) throw new Error("Mot de passe actuel incorrect.");
      const { error } = await supabase.auth.updateUser({ password: next });
      if (error) throw error;
      setCurrent(""); setNext(""); setConfirm("");
      toast.success("Mot de passe modifié.");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const logoutOthers = async () => {
    const { error } = await supabase.auth.signOut({ scope: "others" });
    if (error) toast.error(error.message);
    else toast.success("Vos autres appareils ont été déconnectés.");
  };

  const transfer = async () => {
    setProgress("Recherche des photos...");
    try {
      const { total, errors } = await transferOldImages((done, all) => setProgress(`${done} / ${all} photos`));
      if (total === 0) toast.info("Aucune photo à transférer.");
      else if (errors.length) toast.error(`${total - errors.length} photo(s) transférée(s), ${errors.length} en échec : ${errors[0]}`);
      else toast.success(`${total} photo(s) transférée(s) sur Cloudinary.`);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setProgress(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start" style={{ color: "#1B2A4A" }}>
      <Card className="p-6">
        <h2 className="text-sm font-bold mb-4">Changer le mot de passe</h2>
        <form onSubmit={changePassword} className="space-y-4">
          <input type="email" value={email} readOnly autoComplete="username" aria-label="Compte" className="w-full px-3 py-2.5 text-sm rounded-lg outline-none opacity-70" style={inputStyle} />
          {([
            ["Mot de passe actuel", current, setCurrent, "current-password"],
            ["Nouveau mot de passe", next, setNext, "new-password"],
            ["Confirmer le nouveau mot de passe", confirm, setConfirm, "new-password"],
          ] as const).map(([label, value, set, autoComplete]) => (
            <label key={label} className="block text-xs font-semibold">
              {label}
              <input type="password" required value={value} onChange={e => set(e.target.value)} autoComplete={autoComplete} className="mt-1.5 w-full px-3 py-2.5 text-sm font-normal rounded-lg outline-none" style={inputStyle} />
            </label>
          ))}
          <button disabled={saving || !email} className="w-full py-2.5 text-sm font-bold rounded-xl text-white disabled:opacity-60" style={{ background: "#1B2A4A" }}>
            {saving ? "Enregistrement..." : "Changer le mot de passe"}
          </button>
        </form>
      </Card>

      <div className="space-y-5">
        <Card className="p-6">
          <h2 className="text-sm font-bold mb-2">Photos</h2>
          <p className="text-sm mb-4" style={{ color: "#56637F" }}>
            Les nouvelles photos sont enregistrées sur Cloudinary. Ce bouton y copie aussi les anciennes, encore stockées sur Supabase. Les originaux ne sont pas supprimés.
          </p>
          <button onClick={transfer} disabled={progress !== null} className="px-4 py-2.5 text-sm font-bold rounded-xl disabled:opacity-60" style={{ background: "#F5A623", color: "#1B2A4A" }}>
            {progress ?? "Transférer les anciennes photos"}
          </button>
        </Card>
        <Card className="p-6">
          <h2 className="text-sm font-bold mb-4">Sessions</h2>
          <div className="flex flex-wrap gap-3">
            <button onClick={logoutOthers} className="px-4 py-2 text-sm font-medium rounded-lg" style={{ background: "#EDF0F5" }}>Déconnecter mes autres appareils</button>
            <button onClick={onLogout} className="px-4 py-2 text-sm font-medium rounded-lg text-white" style={{ background: "#C8321F" }}>Se déconnecter</button>
          </div>
        </Card>
      </div>
    </div>
  );
}
