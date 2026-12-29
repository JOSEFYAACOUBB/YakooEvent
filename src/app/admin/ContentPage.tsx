/** @jsxImportSource ./i18n */
import { useEffect, useState } from "react";
import { Upload } from "lucide-react";
import { toast } from "./i18n/toast";
import { SITE_DEFAULTS } from "../../lib/siteDefaults";
import { uploadImage } from "../../lib/images";
import { supabase } from "../../supabaseClient";
import { Card } from "./shared";
import LegalTab from "./LegalTab";
import MealsTab from "./MealsTab";
import PrepareTab from "./PrepareTab";
import TranslationsTab from "./TranslationsTab";

/** Noms simples des onglets ; les autres se comprennent déjà. */
const TAB_NAMES: Record<string, string> = { Hero: "Haut de la page", Footer: "Téléphone et adresse", SEO: "Google" };

export default function ContentPage({ part }: { part?: string | null }) {
  const [tab, setTab] = useState("Hero");
  const [loading, setLoading] = useState(true);
  const [heroTitle, setHeroTitle] = useState(SITE_DEFAULTS.hero_title);
  const [heroSub, setHeroSub] = useState(SITE_DEFAULTS.hero_subtitle);
  const [heroCta1Text, setHeroCta1Text] = useState(SITE_DEFAULTS.hero_cta1_text);
  const [heroCta1Url, setHeroCta1Url] = useState(SITE_DEFAULTS.hero_cta1_url);
  const [heroCta2Text, setHeroCta2Text] = useState(SITE_DEFAULTS.hero_cta2_text);
  const [heroCta2Url, setHeroCta2Url] = useState(SITE_DEFAULTS.hero_cta2_url);

  // About
  const [aboutMission, setAboutMission] = useState(SITE_DEFAULTS.about_mission);
  const [aboutVision, setAboutVision] = useState(SITE_DEFAULTS.about_vision);

  // Footer
  const [footerTagline, setFooterTagline] = useState(SITE_DEFAULTS.footer_tagline);
  const [footerPhone, setFooterPhone] = useState(SITE_DEFAULTS.footer_phone);
  const [footerEmail, setFooterEmail] = useState(SITE_DEFAULTS.footer_email);
  const [footerAddress, setFooterAddress] = useState(SITE_DEFAULTS.footer_address);
  const [footerFacebook, setFooterFacebook] = useState(SITE_DEFAULTS.footer_facebook);
  const [footerInstagram, setFooterInstagram] = useState(SITE_DEFAULTS.footer_instagram);
  const [footerYoutube, setFooterYoutube] = useState(SITE_DEFAULTS.footer_youtube);

  // SEO
  const [seoTitle, setSeoTitle] = useState(SITE_DEFAULTS.seo_title);
  const [seoDescription, setSeoDescription] = useState(SITE_DEFAULTS.seo_description);

  // Custom Site Images
  const [heroImg, setHeroImg] = useState("");
  const [aboutImg1, setAboutImg1] = useState("");
  const [aboutImg2, setAboutImg2] = useState("");
  const [faqContactImg, setFaqContactImg] = useState("");
  const [contactMapImg, setContactMapImg] = useState("");

  const [isUploadingImage, setIsUploadingImage] = useState<string | null>(null);

  const tabs = ["Hero", "À propos", "Images du site", "Footer", "SEO", "Préparer sa journée", "Carte des repas", "Traductions", "Pages légales"];

  useEffect(() => { if (part && tabs.includes(part)) setTab(part); }, [part]);

  useEffect(() => {
    fetchContent();
  }, []);

  const fetchContent = async () => {
    try {
      const { data, error } = await supabase.from('site_content').select('*');
      if (error) throw error;
      if (data && data.length > 0) {
        const contentMap: Record<string, string> = {};
        data.forEach((row: any) => {
          contentMap[row.key_name] = row.content_value;
        });

        if (contentMap['hero_title']) setHeroTitle(contentMap['hero_title']);
        if (contentMap['hero_subtitle']) setHeroSub(contentMap['hero_subtitle']);
        if (contentMap['hero_cta1_text']) setHeroCta1Text(contentMap['hero_cta1_text']);
        if (contentMap['hero_cta1_url']) setHeroCta1Url(contentMap['hero_cta1_url']);
        if (contentMap['hero_cta2_text']) setHeroCta2Text(contentMap['hero_cta2_text']);
        if (contentMap['hero_cta2_url']) setHeroCta2Url(contentMap['hero_cta2_url']);

        if (contentMap['about_mission']) setAboutMission(contentMap['about_mission']);
        if (contentMap['about_vision']) setAboutVision(contentMap['about_vision']);

        if (contentMap['footer_tagline']) setFooterTagline(contentMap['footer_tagline']);
        if (contentMap['footer_phone']) setFooterPhone(contentMap['footer_phone']);
        if (contentMap['footer_email']) setFooterEmail(contentMap['footer_email']);
        if (contentMap['footer_address']) setFooterAddress(contentMap['footer_address']);
        if (contentMap['footer_facebook']) setFooterFacebook(contentMap['footer_facebook']);
        if (contentMap['footer_instagram']) setFooterInstagram(contentMap['footer_instagram']);
        if (contentMap['footer_youtube']) setFooterYoutube(contentMap['footer_youtube']);

        if (contentMap['seo_title']) setSeoTitle(contentMap['seo_title']);
        if (contentMap['seo_description']) setSeoDescription(contentMap['seo_description']);

        // Custom Images
        if (contentMap['hero_img']) setHeroImg(contentMap['hero_img']);
        if (contentMap['about_img_1']) setAboutImg1(contentMap['about_img_1']);
        if (contentMap['about_img_2']) setAboutImg2(contentMap['about_img_2']);
        if (contentMap['faq_contact_img']) setFaqContactImg(contentMap['faq_contact_img']);
        if (contentMap['contact_map_img']) setContactMapImg(contentMap['contact_map_img']);
      }
    } catch (e: any) {
      console.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, key: string, setter: (val: string) => void) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingImage(key);
    try {
      setter(await uploadImage(file, "site"));
      toast.success("Image envoyée. Cliquez sur Enregistrer pour l'appliquer.");
    } catch (err: any) {
      toast.error("Erreur: " + err.message);
    } finally {
      setIsUploadingImage(null);
    }
  };

  const renderImageField = (label: string, value: string, setter: (val: string) => void, key: string) => {
    return (
      <div className="space-y-2 p-3 rounded-lg border bg-gray-50" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
        <label className="block text-xs font-semibold" style={{ color: "#1B2A4A" }}>{label}</label>
        <div className="flex gap-3 items-center">
          {value && (
            <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-100 border flex-shrink-0">
              <img src={value} alt="Preview" className="w-full h-full object-cover" />
            </div>
          )}
          <div className="flex-1 space-y-2">
            <input 
              value={value} 
              onChange={e => setter(e.target.value)} 
              className="w-full px-3 py-1.5 text-xs rounded outline-none border" 
              style={{ background: "#fff", color: "#1B2A4A" }} 
              placeholder="URL de l'image (ou téléversez ci-dessous)" 
            />
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-white border rounded cursor-pointer hover:bg-gray-100 transition-colors">
                <Upload size={12} style={{ color: "#F5A623" }} />
                <span>{isUploadingImage === key ? "Téléversement..." : "Téléverser"}</span>
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={e => handleImageUpload(e, key, setter)} 
                  className="hidden" 
                  disabled={isUploadingImage !== null} 
                />
              </label>
              {value && (
                <button 
                  onClick={() => setter("")} 
                  className="px-2 py-1 text-[11px] font-medium text-red-600 bg-white border border-red-200 rounded hover:bg-red-50"
                >
                  Supprimer
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const handleSaveKeys = async (keys: Record<string, string>) => {
    try {
      const payloads = Object.entries(keys).map(([key, val]) => ({
        key_name: key,
        content_value: String(val),
        description: "Géré via l'éditeur d'administration"
      }));
      const { error } = await supabase.from('site_content').upsert(payloads, { onConflict: 'key_name' });
      if (error) throw error;
      toast.success("Contenu enregistré avec succès !");
      fetchContent();
    } catch (e: any) {
      toast.error("Erreur lors de l'enregistrement: " + e.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-1 flex-wrap">
        {tabs.map(t => (
          <button key={t} onClick={() => setTab(t)} className="px-4 py-2 text-sm font-medium rounded-lg transition-colors"
            style={{ background: tab === t ? "#1B2A4A" : "white", color: tab === t ? "white" : "#56637F", boxShadow: tab === t ? "none" : "0 0 0 1px rgba(27,42,74,0.16)" }}>{TAB_NAMES[t] ?? t}</button>
        ))}
      </div>

      {tab === "Hero" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card className="p-5 space-y-4">
            <h3 className="font-semibold text-sm" style={{ color: "#1B2A4A" }}>Première section</h3>
            <div><label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Titre principal</label><input value={heroTitle} onChange={e => setHeroTitle(e.target.value)} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
            <div><label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Texte sous le titre</label><textarea rows={3} value={heroSub} onChange={e => setHeroSub(e.target.value)} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none resize-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Bouton 1 : texte</label><input value={heroCta1Text} onChange={e => setHeroCta1Text(e.target.value)} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
              <div><label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Bouton 1 : lien</label><input value={heroCta1Url} onChange={e => setHeroCta1Url(e.target.value)} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
              <div><label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Bouton 2 : texte</label><input value={heroCta2Text} onChange={e => setHeroCta2Text(e.target.value)} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
              <div><label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Bouton 2 : lien</label><input value={heroCta2Url} onChange={e => setHeroCta2Url(e.target.value)} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Photo</label>
              {renderImageField("Photo du milieu, dans la section juste après la première", heroImg, setHeroImg, "hero_img")}
            </div>
            <button onClick={() => handleSaveKeys({
              hero_title: heroTitle,
              hero_subtitle: heroSub,
              hero_cta1_text: heroCta1Text,
              hero_cta1_url: heroCta1Url,
              hero_cta2_text: heroCta2Text,
              hero_cta2_url: heroCta2Url,
              hero_img: heroImg
            })}
              className="w-full py-2.5 text-sm font-semibold rounded-lg text-white" style={{ background: "#F5A623", color: "#1B2A4A" }}>
              Enregistrer les modifications
            </button>
          </Card>
          <Card className="p-5">
            <h3 className="font-semibold text-sm mb-4" style={{ color: "#1B2A4A" }}>Aperçu mobile</h3>
            <div className="mx-auto w-[260px] h-[520px] rounded-[20px] overflow-hidden flex flex-col" style={{ border: "8px solid #1B2A4A", background: "#F5A623", color: "#1B2A4A" }}>
              <div className="p-4 space-y-3">
                <div className="font-black uppercase" style={{ fontSize: 38, lineHeight: 0.9, letterSpacing: "-0.03em", overflowWrap: "anywhere" }}>{heroTitle}</div>
                </div>
              <div className="flex-1 min-h-0 flex items-end justify-center" style={{ background: "linear-gradient(to top, #1B2A4A 30%, transparent 30%)" }}>
                <img src={heroImg || SITE_DEFAULTS.hero_img} alt="" className="w-full h-full object-cover" style={{ clipPath: "polygon(38% 0, 74% 0, 62% 100%, 26% 100%)" }} />
              </div>
              <div className="p-4 space-y-3 text-white" style={{ background: "#1B2A4A" }}>
                <p className="text-xs font-medium">{heroSub}</p>
                <div className="py-2 rounded text-xs font-bold text-center" style={{ background: "#F5A623", color: "#1B2A4A" }}>{heroCta1Text}</div>
                <div className="py-2 rounded text-xs font-bold text-center" style={{ border: "2px solid #fff" }}>{heroCta2Text}</div>
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === "Traductions" && <TranslationsTab />}
      {tab === "Préparer sa journée" && <PrepareTab />}
      {tab === "Carte des repas" && <MealsTab />}
      {tab === "Pages légales" && <LegalTab />}

      {tab === "SEO" && (
        <Card className="p-5 max-w-2xl space-y-4">
          <h3 className="font-semibold text-sm" style={{ color: "#1B2A4A" }}>Votre site sur Google</h3>
          <div><label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Titre de la page (Google)</label><input value={seoTitle} onChange={e => setSeoTitle(e.target.value)} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Meta description <span style={{ color: seoDescription.length > 160 ? "#C8321F" : "#56637F" }}>({seoDescription.length}/160)</span></label>
            <textarea rows={3} value={seoDescription} onChange={e => setSeoDescription(e.target.value)} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none resize-none" style={{ background: "#EDF0F5", border: seoDescription.length > 160 ? "1.5px solid #C8321F" : "none", color: "#1B2A4A" }} />
          </div>
          <button onClick={() => handleSaveKeys({
            seo_title: seoTitle,
            seo_description: seoDescription
          })}
            className="px-5 py-2.5 text-sm font-semibold rounded-lg text-white" style={{ background: "#F5A623", color: "#1B2A4A" }}>
            Enregistrer
          </button>
        </Card>
      )}

      {tab === "Footer" && (
        <Card className="p-5 max-w-2xl space-y-4">
          <h3 className="font-semibold text-sm" style={{ color: "#1B2A4A" }}>Téléphone, adresse et réseaux sociaux</h3>
          <div><label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Phrase du pied de page</label><input value={footerTagline} onChange={e => setFooterTagline(e.target.value)} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
          <div><label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Téléphone</label><input value={footerPhone} onChange={e => setFooterPhone(e.target.value)} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
          <div><label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Email</label><input value={footerEmail} onChange={e => setFooterEmail(e.target.value)} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
          <div><label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Adresse</label><input value={footerAddress} onChange={e => setFooterAddress(e.target.value)} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
          <div className="grid grid-cols-3 gap-3">
            <div><label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Facebook</label><input value={footerFacebook} onChange={e => setFooterFacebook(e.target.value)} className="w-full px-3 py-2.5 text-xs rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
            <div><label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Instagram</label><input value={footerInstagram} onChange={e => setFooterInstagram(e.target.value)} className="w-full px-3 py-2.5 text-xs rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
            <div><label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>YouTube</label><input value={footerYoutube} onChange={e => setFooterYoutube(e.target.value)} className="w-full px-3 py-2.5 text-xs rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
          </div>
          <button onClick={() => handleSaveKeys({
            footer_tagline: footerTagline,
            footer_phone: footerPhone,
            footer_email: footerEmail,
            footer_address: footerAddress,
            footer_facebook: footerFacebook,
            footer_instagram: footerInstagram,
            footer_youtube: footerYoutube
          })}
            className="px-5 py-2.5 text-sm font-semibold rounded-lg text-white" style={{ background: "#F5A623", color: "#1B2A4A" }}>
            Enregistrer
          </button>
        </Card>
      )}

      {tab === "À propos" && (
        <Card className="p-5 max-w-2xl space-y-4">
          <h3 className="font-semibold text-sm" style={{ color: "#1B2A4A" }}>Éditeur À propos</h3>
          <div><label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Mission</label><textarea rows={3} value={aboutMission} onChange={e => setAboutMission(e.target.value)} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none resize-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
          <div><label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Citation vision</label><textarea rows={2} value={aboutVision} onChange={e => setAboutVision(e.target.value)} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none resize-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
          <button onClick={() => handleSaveKeys({
            about_mission: aboutMission,
            about_vision: aboutVision
          })}
            className="px-5 py-2.5 text-sm font-semibold rounded-lg text-white" style={{ background: "#F5A623", color: "#1B2A4A" }}>
            Enregistrer
          </button>
        </Card>
      )}
      {tab === "Images du site" && (
        <Card className="p-5 max-w-2xl space-y-4">
          <h3 className="font-semibold text-sm" style={{ color: "#1B2A4A" }}>Images d'illustration du site</h3>
          <p className="text-xs" style={{ color: "#56637F" }}>Ces images s'affichent à différents endroits clés du site. Vous pouvez saisir une URL directe ou téléverser vos propres images.</p>
          
          <div className="space-y-4">
            {renderImageField("À propos : grande photo", aboutImg1, setAboutImg1, "about_img_1")}
            {renderImageField("À propos : petite photo", aboutImg2, setAboutImg2, "about_img_2")}
            {renderImageField("Questions fréquentes : photo (facultative)", faqContactImg, setFaqContactImg, "faq_contact_img")}
            {renderImageField("Contact : photo (facultative)", contactMapImg, setContactMapImg, "contact_map_img")}
          </div>

          <button 
            onClick={() => handleSaveKeys({
              about_img_1: aboutImg1,
              about_img_2: aboutImg2,
              faq_contact_img: faqContactImg,
              contact_map_img: contactMapImg,
            })}
            className="px-5 py-2.5 text-sm font-semibold rounded-lg text-white" 
            style={{ background: "#F5A623", color: "#1B2A4A" }}
          >
            Enregistrer les images
          </button>
        </Card>
      )}

    </div>
  );
}
