import { useEffect, useState } from "react";
import { Clock as ClockIcon, ExternalLink, Facebook, Heart, Instagram, MessageCircle, Send, Share2, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../../supabaseClient";
import { Card, useLang } from "./shared";

export default function SocialPage() {
  const { lang } = useLang();
  const [igToken, setIgToken] = useState("");
  const [fbPageId, setFbPageId] = useState("");
  const [fbToken, setFbToken] = useState("");
  const [autoPost, setAutoPost] = useState(true);
  const [postOnReservation, setPostOnReservation] = useState(false);
  const [syncReviews, setSyncReviews] = useState(true);
  const [connected, setConnected] = useState({ ig: false, fb: false });

  useEffect(() => {
    fetchSocialSettings();
  }, []);

  const fetchSocialSettings = async () => {
    try {
      const { data, error } = await supabase.from('social_settings').select('*');
      if (error) throw error;
      if (data && data.length > 0) {
        const ig = data.find((s: any) => s.platform === 'instagram');
        const fb = data.find((s: any) => s.platform === 'facebook');
        if (ig) {
          setIgToken(ig.token || "");
          setConnected(c => ({ ...c, ig: ig.enabled }));
          setAutoPost(ig.auto_post);
        }
        if (fb) {
          setFbPageId(fb.page_id || "");
          setFbToken(fb.token || "");
          setConnected(c => ({ ...c, fb: fb.enabled }));
        }
      }
    } catch (e: any) {
      console.error(e.message);
    }
  };

  const saveSettings = async (platform: string, token: string, pageId: string, enabled: boolean, autoPostVal?: boolean) => {
    try {
      const payload = {
        platform,
        token,
        page_id: pageId,
        enabled,
        auto_post: autoPostVal !== undefined ? autoPostVal : autoPost
      };
      const { error } = await supabase.from('social_settings').upsert([payload], { onConflict: 'platform' });
      if (error) throw error;
      toast.success("Paramètres mis à jour !");
      fetchSocialSettings();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const mockIgPosts = [
    { id: 1, img: "photo-1504280390367-361c6d9f38f4", likes: 142, comments: 18, caption: "Une journée incroyable d'accrobranche ! 🌲 #YakooEvents" },
    { id: 2, img: "photo-1544551763-46a013bb70d5", likes: 98, comments: 12, caption: "Kayak sous le soleil de Tunisie 🚣 #Aventure" },
    { id: 3, img: "photo-1581578731548-c64695cc6952", likes: 203, comments: 31, caption: "Team building paintball avec TechCorp 🎯 #Corporate" },
    { id: 4, img: "photo-1542744173-8e7e53415bb0", likes: 87, comments: 9, caption: "Séminaire en plein air pour BFI Group 🤝" },
    { id: 5, img: "photo-1551632811-561732d1e306", likes: 174, comments: 24, caption: "Tyrolienne 200m — sensations garanties! 🪂" },
    { id: 6, img: "photo-1478131143081-80f7f84ca84d", likes: 115, comments: 16, caption: "Camping étoilé, soirée inoubliable ⛺✨" },
  ];
  const fbStats = { followers: 4820, likes: 4650, posts: 312, reach: 18400, checkins: 234 };
  const igStats = { followers: 6740, following: 412, posts: 287, avgLikes: 134, reach: 22100 };
  const isAr = lang === "ar";
  return (
    <div className="space-y-5" style={{ fontFamily: isAr ? "'Noto Sans Arabic', sans-serif" : "Inter, sans-serif", direction: isAr ? "rtl" : "ltr" }}>
      {/* Connection status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Instagram */}
        <Card className="overflow-hidden">
          <div className="px-5 py-4 flex items-center gap-3" style={{ background: "linear-gradient(135deg, #833ab4, #fd1d1d, #fcb045)" }}>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-white/20"><Instagram size={22} style={{ color: "white" }} /></div>
            <div className="flex-1"><div className="font-bold text-white">Instagram Business</div><div className="text-xs mt-0.5 text-white/70">@yakooevents</div></div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full" style={{ background: connected.ig ? "#22C55E" : "#EF4444" }} />
              <span className="text-xs font-semibold text-white">{connected.ig ? "Connecté" : "Déconnecté"}</span>
            </div>
          </div>
          <div className="p-5">
            <div className="grid grid-cols-3 gap-3 mb-4">
              {[["Abonnés", igStats.followers.toLocaleString("fr-FR")], ["Publications", igStats.posts], ["Portée moy.", igStats.reach.toLocaleString("fr-FR")]].map(([l, v]) => (
                <div key={l} className="text-center rounded-xl py-3" style={{ background: "#F8F9FB" }}>
                  <div className="text-base font-bold" style={{ color: "#1B2A4A" }}>{v}</div>
                  <div className="text-xs mt-0.5" style={{ color: "#6B7A99" }}>{l}</div>
                </div>
              ))}
            </div>
            <div className="space-y-3">
              <div><label className="block text-xs font-semibold mb-1" style={{ color: "#6B7A99" }}>Access Token</label><input value={igToken} onChange={e => setIgToken(e.target.value)} type="password" className="w-full px-3 py-2 text-sm rounded-lg outline-none font-mono" style={{ background: "#F0F2F5", border: "none", color: "#1B2A4A" }} /></div>
            </div>
            <button onClick={() => saveSettings("instagram", igToken, "", true)}
              className="mt-4 w-full py-2.5 text-sm font-bold rounded-xl text-white" style={{ background: "linear-gradient(135deg, #833ab4, #fd1d1d, #fcb045)" }}>
              {connected.ig ? "Reconnecter" : "Connecter Instagram"}
            </button>
          </div>
        </Card>
        {/* Facebook */}
        <Card className="overflow-hidden">
          <div className="px-5 py-4 flex items-center gap-3" style={{ background: "#1877F2" }}>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-white/20"><Facebook size={22} style={{ color: "white" }} /></div>
            <div className="flex-1"><div className="font-bold text-white">Facebook Page</div><div className="text-xs mt-0.5 text-white/70">Yakoo Events</div></div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full" style={{ background: connected.fb ? "#22C55E" : "#EF4444" }} />
              <span className="text-xs font-semibold text-white">{connected.fb ? "Connecté" : "Déconnecté"}</span>
            </div>
          </div>
          <div className="p-5">
            <div className="grid grid-cols-3 gap-3 mb-4">
              {[["Abonnés", fbStats.followers.toLocaleString("fr-FR")], ["J'aime", fbStats.likes.toLocaleString("fr-FR")], ["Check-ins", fbStats.checkins]].map(([l, v]) => (
                <div key={l} className="text-center rounded-xl py-3" style={{ background: "#F8F9FB" }}>
                  <div className="text-base font-bold" style={{ color: "#1B2A4A" }}>{v}</div>
                  <div className="text-xs mt-0.5" style={{ color: "#6B7A99" }}>{l}</div>
                </div>
              ))}
            </div>
            <div className="space-y-2">
              <div><label className="block text-xs font-semibold mb-1" style={{ color: "#6B7A99" }}>Page ID</label><input value={fbPageId} onChange={e => setFbPageId(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg outline-none font-mono" style={{ background: "#F0F2F5", border: "none", color: "#1B2A4A" }} /></div>
              <div><label className="block text-xs font-semibold mb-1" style={{ color: "#6B7A99" }}>Access Token</label><input value={fbToken} onChange={e => setFbToken(e.target.value)} type="password" className="w-full px-3 py-2 text-sm rounded-lg outline-none font-mono" style={{ background: "#F0F2F5", border: "none", color: "#1B2A4A" }} /></div>
            </div>
            <button onClick={() => saveSettings("facebook", fbToken, fbPageId, true)}
              className="mt-4 w-full py-2.5 text-sm font-bold rounded-xl text-white" style={{ background: "#1877F2" }}>
              {connected.fb ? "Reconnecter" : "Connecter Facebook"}
            </button>
          </div>
        </Card>
      </div>

      {/* Automation */}
      <Card className="p-5">
        <h3 className="font-semibold text-sm mb-4" style={{ color: "#1B2A4A" }}>Automatisation & Synchronisation</h3>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {[
            { label: "Publication automatique", sub: "Publier les nouvelles activités sur FB & IG", val: autoPost, set: setAutoPost },
            { label: "Post sur réservation confirmée", sub: "Partager automatiquement chaque booking", val: postOnReservation, set: setPostOnReservation },
            { label: "Synchroniser les avis", sub: "Importer les avis Facebook vers Yakoo", val: syncReviews, set: setSyncReviews },
          ].map(item => (
            <div key={item.label} className="flex items-start justify-between p-4 rounded-xl" style={{ background: "#F8F9FB", border: "1px solid rgba(27,42,74,0.06)" }}>
              <div className="flex-1 min-w-0 pr-3">
                <div className="text-sm font-semibold" style={{ color: "#1B2A4A" }}>{item.label}</div>
                <div className="text-xs mt-0.5" style={{ color: "#6B7A99" }}>{item.sub}</div>
              </div>
              <button onClick={() => item.set(p => !p)} className="w-11 h-6 rounded-full relative transition-colors flex-shrink-0 mt-0.5" style={{ background: item.val ? "#F5A623" : "#E8EBF0" }}>
                <div className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-all duration-200" style={{ left: item.val ? "calc(100% - 20px)" : 4 }} />
              </button>
            </div>
          ))}
        </div>
        <button onClick={() => {
          saveSettings("instagram", igToken, "", connected.ig, autoPost);
          saveSettings("facebook", fbToken, fbPageId, connected.fb);
        }} className="mt-4 px-5 py-2.5 text-sm font-bold rounded-xl text-white" style={{ background: "#F5A623", color: "#0F1C30" }}>
          Enregistrer la configuration
        </button>
      </Card>

      {/* Instagram feed preview */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Instagram size={18} style={{ color: "#E1306C" }} />
            <h3 className="font-semibold text-sm" style={{ color: "#1B2A4A" }}>Aperçu flux Instagram</h3>
          </div>
          <a href="https://instagram.com/yakooevents" target="_blank" rel="noopener" className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: "#E1306C" }}>
            Voir le profil <ExternalLink size={11} />
          </a>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
          {mockIgPosts.map(post => (
            <div key={post.id} className="relative group rounded-xl overflow-hidden cursor-pointer" style={{ aspectRatio: "1" }}>
              <img src={`https://images.unsplash.com/${post.img}?w=200&h=200&fit=crop&auto=format`} alt="" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                <div className="flex items-center gap-1 text-white text-xs"><Heart size={12} fill="white" />{post.likes}</div>
                <div className="flex items-center gap-1 text-white text-xs"><MessageCircle size={12} />{post.comments}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2 text-xs" style={{ color: "#6B7A99" }}>
          <div className="w-2 h-2 rounded-full" style={{ background: "#22C55E" }} />
          Aperçu d'exemple : le flux Instagram n'est pas encore connecté
        </div>
      </Card>

      {/* Post composer */}
      <Card className="p-5">
        <h3 className="font-semibold text-sm mb-4" style={{ color: "#1B2A4A" }}>Composer une publication</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-3">
            <textarea rows={4} placeholder="Rédigez votre publication..." className="w-full px-4 py-3 text-sm rounded-xl outline-none resize-none" style={{ background: "#F8F9FB", border: "1.5px solid rgba(27,42,74,0.1)", color: "#1B2A4A" }} />
            <div className="flex gap-2 flex-wrap">
              {["#YakooEvents", "#Aventure", "#TeamBuilding", "#Tunisie"].map(tag => (
                <button key={tag} className="px-2.5 py-1 rounded-full text-xs font-medium" style={{ background: "#F0F2F5", color: "#6B7A99" }}>{tag}</button>
              ))}
            </div>
            <div className="flex gap-2">
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" defaultChecked style={{ accentColor: "#1877F2" }} /><Facebook size={14} style={{ color: "#1877F2" }} /><span className="text-xs" style={{ color: "#1B2A4A" }}>Facebook</span></label>
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" defaultChecked style={{ accentColor: "#E1306C" }} /><Instagram size={14} style={{ color: "#E1306C" }} /><span className="text-xs" style={{ color: "#1B2A4A" }}>Instagram</span></label>
            </div>
            <div className="flex gap-2">
              <button onClick={() => toast.info("La publication automatique n'est pas encore disponible.")} className="flex-1 py-2.5 text-sm font-bold rounded-xl text-white flex items-center justify-center gap-2" style={{ background: "#1B2A4A" }}><Send size={14} /> Publier maintenant</button>
              <button onClick={() => toast.info("La publication automatique n'est pas encore disponible.")} className="flex-1 py-2.5 text-sm font-bold rounded-xl border flex items-center justify-center gap-2" style={{ borderColor: "#1B2A4A", color: "#1B2A4A" }}><ClockIcon size={14} /> Programmer</button>
            </div>
          </div>
          <div className="rounded-xl overflow-hidden" style={{ background: "#F8F9FB", border: "1px solid rgba(27,42,74,0.08)" }}>
            <div className="px-4 py-2.5 border-b flex items-center gap-2" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
              <div className="w-5 h-5 rounded-full" style={{ background: "#1877F2" }} />
              <span className="text-xs font-bold" style={{ color: "#1B2A4A" }}>Aperçu Facebook</span>
            </div>
            <div className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm" style={{ background: "#F5A623", color: "#0F1C30" }}>YE</div>
                <div><div className="text-xs font-bold" style={{ color: "#1B2A4A" }}>Yakoo Events</div><div className="text-xs" style={{ color: "#6B7A99" }}>À l'instant · 🌍</div></div>
              </div>
              <div className="text-xs mb-3" style={{ color: "#1B2A4A" }}>Votre texte apparaîtra ici avec les hashtags et l'image sélectionnée.</div>
              <div className="rounded-xl overflow-hidden h-32 bg-gray-100">
                <img src="https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=300&h=128&fit=crop&auto=format" alt="" className="w-full h-full object-cover" />
              </div>
              <div className="flex gap-4 mt-3 pt-3 border-t text-xs" style={{ borderColor: "rgba(27,42,74,0.08)", color: "#6B7A99" }}>
                <span className="flex items-center gap-1"><ThumbsUp size={11} /> J'aime</span>
                <span className="flex items-center gap-1"><MessageCircle size={11} /> Commenter</span>
                <span className="flex items-center gap-1"><Share2 size={11} /> Partager</span>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
