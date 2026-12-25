import { useEffect, useState } from "react";
import { Award, Coins, Crown, Users, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../../supabaseClient";
import { Card, avatarColor, initials, useLang } from "./shared";

type LoyaltyTier = "Bronze" | "Silver" | "Gold" | "Platinum";

interface LoyaltyClient { id: number; name: string; email: string; phone: string; points: number; totalSpent: number; reservations: number; joined: string; lastActivity: string; }

const loyaltyTierDef = (pts: number): LoyaltyTier => pts >= 2000 ? "Platinum" : pts >= 1000 ? "Gold" : pts >= 500 ? "Silver" : "Bronze";

const loyaltyTierColors: Record<LoyaltyTier, { bg: string; text: string; border: string; icon: string }> = {
  "Bronze": { bg: "rgba(180,120,60,0.1)", text: "#7C5C3A", border: "rgba(180,120,60,0.3)", icon: "🥉" },
  "Silver": { bg: "rgba(107,114,128,0.1)", text: "#4B5563", border: "rgba(107,114,128,0.3)", icon: "🥈" },
  "Gold": { bg: "rgba(245,166,35,0.12)", text: "#8F5400", border: "rgba(245,166,35,0.4)", icon: "🥇" },
  "Platinum": { bg: "rgba(59,76,116,0.1)", text: "#3B4C74", border: "rgba(59,76,116,0.3)", icon: "💎" },
};

const TIER_THRESHOLDS = [{ tier: "Bronze", min: 0, max: 499 }, { tier: "Silver", min: 500, max: 999 }, { tier: "Gold", min: 1000, max: 1999 }, { tier: "Platinum", min: 2000, max: Infinity }];

const rewards = [
  { id: 1, name: "Réduction 10%", points: 100, icon: "🏷️", desc: "10% sur votre prochaine réservation" },
  { id: 2, name: "Activité offerte", points: 500, icon: "🎯", desc: "1 activité gratuite de votre choix" },
  { id: 3, name: "Pack Silver offert", points: 1000, icon: "🎁", desc: "Pack Silver complet pour un groupe" },
  { id: 4, name: "Weekend Aventure", points: 2000, icon: "⛺", desc: "Weekend camping aventure pour 2" },
];

export default function LoyaltyPage() {
  const { lang } = useLang();
  const [clients, setClients] = useState<LoyaltyClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<LoyaltyClient | null>(null);
  const [showAddPoints, setShowAddPoints] = useState<LoyaltyClient | null>(null);
  const [showRedeem, setShowRedeem] = useState<LoyaltyClient | null>(null);
  const [pointsToAdd, setPointsToAdd] = useState("");
  const [pointsReason, setPointsReason] = useState("Réservation");

  useEffect(() => {
    fetchLoyaltyClients();
  }, []);

  const fetchLoyaltyClients = async () => {
    try {
      const { data, error } = await supabase.from('loyalty_clients').select('*').order('points', { ascending: false });
      if (error) throw error;
      if (data && data.length > 0) {
        const formatted = data.map((c: any) => ({
          id: c.id,
          name: c.name,
          email: c.email,
          phone: c.phone || "",
          points: c.points,
          totalSpent: Number(c.total_spent || 0),
          reservations: c.reservations || 0,
          joined: c.joined || "",
          lastActivity: c.last_activity || ""
        }));
        setClients(formatted);
        if (selected) {
          const fresh = formatted.find(x => x.id === selected.id);
          if (fresh) setSelected(fresh);
        }
      } else {
        setClients([]);
      }
    } catch (e: any) {
      toast.error("Chargement impossible : " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const addPoints = async (client: LoyaltyClient) => {
    const pts = Number(pointsToAdd);
    if (!pts || pts <= 0) { toast.error("Nombre de points invalide."); return; }
    try {
      const nextPoints = client.points + pts;
      const { error } = await supabase.from('loyalty_clients').update({ points: nextPoints, last_activity: "Points ajoutés: " + pointsReason }).eq('id', client.id);
      if (error) throw error;
      setShowAddPoints(null); 
      setPointsToAdd(""); 
      toast.success(`+${pts} points ajoutés à ${client.name} !`);
      fetchLoyaltyClients();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const redeemPoints = async (client: LoyaltyClient, reward: typeof rewards[0]) => {
    if (client.points < reward.points) { toast.error(`Pas assez de points. Il manque ${reward.points - client.points} pts.`); return; }
    try {
      const nextPoints = client.points - reward.points;
      const { error } = await supabase.from('loyalty_clients').update({ points: nextPoints, last_activity: "Récompense: " + reward.name }).eq('id', client.id);
      if (error) throw error;
      setShowRedeem(null); 
      toast.success(`"${reward.name}" échangé pour ${client.name} !`);
      fetchLoyaltyClients();
    } catch (e: any) {
      toast.error(e.message);
    }
  };
  const totalPoints = clients.reduce((s, c) => s + c.points, 0);
  const platinumCount = clients.filter(c => loyaltyTierDef(c.points) === "Platinum").length;
  const goldCount = clients.filter(c => loyaltyTierDef(c.points) === "Gold").length;
  return (
    <div className="space-y-5" style={{ direction: lang === "ar" ? "rtl" : "ltr" }}>
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Membres actifs", val: clients.length, icon: <Users size={20} />, bg: "rgba(27,42,74,0.08)", c: "#1B2A4A" },
          { label: "Points en circulation", val: totalPoints.toLocaleString("fr-FR"), icon: <Coins size={20} />, bg: "rgba(245,166,35,0.12)", c: "#F5A623" },
          { label: "Membres Platinum", val: platinumCount, icon: <Crown size={20} />, bg: "rgba(59,76,116,0.1)", c: "#3B4C74" },
          { label: "Membres Gold", val: goldCount, icon: <Award size={20} />, bg: "rgba(245,166,35,0.12)", c: "#8F5400" },
        ].map(k => (
          <Card key={k.label} className="p-5">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ background: k.bg }}><span style={{ color: k.c }}>{k.icon}</span></div>
            <div className="text-2xl font-bold mb-0.5" style={{ color: "#1B2A4A" }}>{k.val}</div>
            <div className="text-xs" style={{ color: "#56637F" }}>{k.label}</div>
          </Card>
        ))}
      </div>
      {/* Tiers guide */}
      <Card className="p-5">
        <h3 className="font-semibold text-sm mb-4" style={{ color: "#1B2A4A" }}>Niveaux de fidélité</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {TIER_THRESHOLDS.map(({ tier, min, max }) => {
            const t = tier as LoyaltyTier; const c = loyaltyTierColors[t];
            return (
              <div key={tier} className="rounded-xl p-4 text-center" style={{ background: c.bg, border: `1px solid ${c.border}` }}>
                <div className="text-3xl mb-2">{c.icon}</div>
                <div className="font-bold text-sm mb-1" style={{ color: c.text }}>{tier}</div>
                <div className="text-xs" style={{ color: "#56637F" }}>{min === 0 ? "0" : min.toLocaleString()}–{max === Infinity ? "∞" : max.toLocaleString()} pts</div>
                <div className="mt-2 text-xs font-semibold" style={{ color: c.text }}>{clients.filter(c => loyaltyTierDef(c.points) === tier).length} membres</div>
              </div>
            );
          })}
        </div>
      </Card>
      {/* Clients list + detail */}
      <div className="flex gap-4">
        <Card className="flex-1 overflow-hidden">
          <div className="px-5 py-4 border-b" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
            <h3 className="font-semibold text-sm" style={{ color: "#1B2A4A" }}>Membres du programme</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr style={{ background: "#F8F9FB" }}>{["Client", "Niveau", "Points", "Dépenses totales", "Réservations", "Dernière activité", "Actions"].map(h => <th key={h} className="px-4 py-3 text-left text-xs font-semibold whitespace-nowrap" style={{ color: "#56637F" }}>{h}</th>)}</tr></thead>
              <tbody>
                {clients.sort((a, b) => b.points - a.points).map(c => {
                  const tier = loyaltyTierDef(c.points); const tc = loyaltyTierColors[tier];
                  return (
                    <tr key={c.id} onClick={() => setSelected(c)} className="border-t hover:bg-gray-50 transition-colors cursor-pointer" style={{ borderColor: "rgba(27,42,74,0.06)", background: selected?.id === c.id ? "rgba(245,166,35,0.03)" : undefined }}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2"><div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ background: avatarColor(c.name) }}>{initials(c.name)}</div><div><div className="text-xs font-semibold" style={{ color: "#1B2A4A" }}>{c.name}</div><div className="text-xs" style={{ color: "#56637F" }}>{c.email}</div></div></div>
                      </td>
                      <td className="px-4 py-3"><div className="flex items-center gap-1.5"><span className="text-base">{tc.icon}</span><span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: tc.bg, color: tc.text }}>{tier}</span></div></td>
                      <td className="px-4 py-3">
                        <div className="text-sm font-bold font-mono" style={{ color: "#8F5400" }}>{c.points.toLocaleString("fr-FR")}</div>
                        <div className="w-full h-1.5 rounded-full mt-1 overflow-hidden" style={{ background: "#EDF0F5" }}>
                          <div className="h-full rounded-full" style={{ width: `${Math.min(100, (c.points / 2000) * 100)}%`, background: tc.text }} />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-mono font-semibold" style={{ color: "#1B2A4A" }}>{c.totalSpent.toLocaleString("fr-FR")} TND</td>
                      <td className="px-4 py-3 text-xs font-bold text-center" style={{ color: "#1B2A4A" }}>{c.reservations}</td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap" style={{ color: "#56637F" }}>{c.lastActivity}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          <button onClick={e => { e.stopPropagation(); setShowAddPoints(c); }} className="px-2 py-1 text-xs font-semibold rounded-lg" style={{ background: "rgba(245,166,35,0.1)", color: "#8F5400" }}>+ Points</button>
                          <button onClick={e => { e.stopPropagation(); setShowRedeem(c); }} className="px-2 py-1 text-xs font-semibold rounded-lg" style={{ background: "rgba(59,76,116,0.1)", color: "#3B4C74" }}>Échanger</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
        {/* Rewards catalog */}
        <div className="w-64 flex-shrink-0 space-y-3">
          <Card className="p-4">
            <h3 className="font-semibold text-sm mb-3" style={{ color: "#1B2A4A" }}>Catalogue récompenses</h3>
            {rewards.map(r => (
              <div key={r.id} className="p-3 rounded-xl mb-2" style={{ background: "#F8F9FB", border: "1px solid rgba(27,42,74,0.06)" }}>
                <div className="flex items-start gap-2">
                  <span className="text-xl flex-shrink-0">{r.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold" style={{ color: "#1B2A4A" }}>{r.name}</div>
                    <div className="text-xs leading-tight mt-0.5" style={{ color: "#56637F" }}>{r.desc}</div>
                    <div className="text-xs font-bold mt-1.5 flex items-center gap-1" style={{ color: "#8F5400" }}>
                      <Coins size={10} />{r.points.toLocaleString("fr-FR")} pts
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </Card>
        </div>
      </div>
      {/* Add points modal */}
      {showAddPoints && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowAddPoints(null)} />
          <div className="relative bg-white rounded-2xl w-full max-w-sm shadow-2xl p-6">
            <div className="flex items-center justify-between mb-5"><h2 className="font-bold" style={{ color: "#1B2A4A" }}>Ajouter des points</h2><button onClick={() => setShowAddPoints(null)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100"><X size={15} style={{ color: "#56637F" }} /></button></div>
            <div className="flex items-center gap-3 p-3 rounded-xl mb-4" style={{ background: "#F8F9FB" }}>
              <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-white text-sm" style={{ background: avatarColor(showAddPoints.name) }}>{initials(showAddPoints.name)}</div>
              <div><div className="text-sm font-bold" style={{ color: "#1B2A4A" }}>{showAddPoints.name}</div><div className="text-xs" style={{ color: "#8F5400" }}>{showAddPoints.points.toLocaleString("fr-FR")} pts actuels</div></div>
            </div>
            <div className="space-y-3">
              <div><label className="block text-xs font-semibold mb-1.5" style={{ color: "#1B2A4A" }}>Points à ajouter</label><input type="number" min={1} value={pointsToAdd} onChange={e => setPointsToAdd(e.target.value)} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none font-mono" placeholder="Ex: 100" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
              <div><label className="block text-xs font-semibold mb-1.5" style={{ color: "#1B2A4A" }}>Raison</label><select value={pointsReason} onChange={e => setPointsReason(e.target.value)} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }}>{["Réservation", "Parrainage", "Anniversaire", "Promotion", "Manuel"].map(r => <option key={r}>{r}</option>)}</select></div>
              {pointsToAdd && <div className="px-3 py-2.5 rounded-xl text-xs font-semibold" style={{ background: "rgba(245,166,35,0.1)", color: "#8F5400" }}>Nouveau solde : {(showAddPoints.points + Number(pointsToAdd)).toLocaleString("fr-FR")} pts → {loyaltyTierDef(showAddPoints.points + Number(pointsToAdd))}</div>}
            </div>
            <div className="flex gap-3 mt-5"><button onClick={() => setShowAddPoints(null)} className="flex-1 py-2.5 text-sm font-medium rounded-lg" style={{ background: "#EDF0F5", color: "#1B2A4A" }}>Annuler</button><button onClick={() => addPoints(showAddPoints)} className="flex-1 py-2.5 text-sm font-bold rounded-lg text-white" style={{ background: "#F5A623", color: "#1B2A4A" }}>Ajouter</button></div>
          </div>
        </div>
      )}
      {/* Redeem modal */}
      {showRedeem && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowRedeem(null)} />
          <div className="relative bg-white rounded-2xl w-full max-w-sm shadow-2xl p-6">
            <div className="flex items-center justify-between mb-5"><h2 className="font-bold" style={{ color: "#1B2A4A" }}>Échanger des points</h2><button onClick={() => setShowRedeem(null)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100"><X size={15} style={{ color: "#56637F" }} /></button></div>
            <div className="flex items-center gap-3 p-3 rounded-xl mb-4" style={{ background: "#F8F9FB" }}>
              <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-white text-sm" style={{ background: avatarColor(showRedeem.name) }}>{initials(showRedeem.name)}</div>
              <div><div className="text-sm font-bold" style={{ color: "#1B2A4A" }}>{showRedeem.name}</div><div className="text-xs font-mono" style={{ color: "#8F5400" }}>{showRedeem.points.toLocaleString("fr-FR")} pts disponibles</div></div>
            </div>
            <div className="space-y-2">
              {rewards.map(r => {
                const canRedeem = showRedeem.points >= r.points;
                return (
                  <button key={r.id} onClick={() => redeemPoints(showRedeem, r)} disabled={!canRedeem}
                    className="w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all disabled:opacity-40"
                    style={{ background: canRedeem ? "rgba(245,166,35,0.06)" : "#F8F9FB", border: canRedeem ? "1.5px solid rgba(245,166,35,0.3)" : "1.5px solid rgba(27,42,74,0.06)" }}>
                    <span className="text-2xl">{r.icon}</span>
                    <div className="flex-1 min-w-0"><div className="text-xs font-bold" style={{ color: "#1B2A4A" }}>{r.name}</div><div className="text-xs" style={{ color: "#56637F" }}>{r.desc}</div></div>
                    <div className="text-xs font-bold font-mono flex-shrink-0" style={{ color: canRedeem ? "#8F5400" : "#69758F" }}>{r.points.toLocaleString("fr-FR")} pts</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
