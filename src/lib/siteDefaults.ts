// Textes affichés tant que rien n'est enregistré dans « Contenu du site ».
// Le site et l'éditeur partagent ces valeurs : l'éditeur montre donc toujours ce qui est en ligne.
export const SITE_DEFAULTS = {
  hero_title: "VOULEZ PLUS PRENEZ TOUT",
  hero_subtitle: "Chez Yakoo Events, les grands espaces deviennent vos terrains de jeu. Oubliez les salles impersonnelles : vivez une expérience qui sort du cadre, littéralement.",
  hero_cta1_text: "Réserver maintenant",
  hero_cta1_url: "#reservation",
  hero_cta2_text: "Découvrir les activités",
  hero_cta2_url: "#activites",
  hero_img: "https://images.unsplash.com/photo-1648853070657-6d58398bee93?w=1800&h=1350&fit=crop&auto=format",
  about_mission: "Agence événementielle tunisienne de premier plan, spécialisée dans les activités de plein air, le team building et l'aventure nature. Nous créons des expériences immersives dans un parc préservé de 3 hectares.",
  about_vision: "Être le parc de référence en Tunisie en matière d'éthique, d'engagement éco-responsable et de satisfaction absolue de nos visiteurs.",
  about_img_1: "https://images.unsplash.com/photo-1480480565647-1c4385c7c0bf?w=1200&h=900&fit=crop&auto=format",
  about_img_2: "https://images.unsplash.com/photo-1637511077877-3c6a00eb32ba?w=700&h=900&fit=crop&auto=format",
  // Page « Préparez votre journée » : une phrase par ligne
  prep_where: "Le parc est ouvert du mardi au dimanche, de 8h à 18h.\nLe grand parking est gratuit, pour les voitures comme pour les cars.\nArrivez un peu en avance, le temps de s'équiper ensemble.",
  prep_bring: "Pantalon long et t-shirt à manches longues\nChaussures fermées et solides, pas de sandales\nUne gourde d'eau\nCasquette et crème solaire\nUne veste pour la fin de journée\nDes vêtements de rechange pour les jeux d'eau\nVos médicaments personnels, si besoin",
  prep_rain: "En cas de doute, appelez-nous avant de partir : nous regardons la météo ensemble.\nSelon le temps, nous pouvons adapter le programme ou choisir une autre date avec vous.",
  prep_safety: "Les consignes sont expliquées avant chaque activité.\nLa plupart des activités sont ouvertes dès 6 ans avec un parent, le paintball à partir de 12 ans.\nSignalez-nous une allergie, une grossesse ou un problème de santé avant de commencer.\nGardez votre casque et votre équipement jusqu'à la fin de l'activité.",
  footer_tagline: "Un parc modèle en pleine nature, est un vécu précieux. Explorez sans limites avec Yakoo Events.",
  footer_phone: "+216 56 501 005",
  footer_email: "yakoo.event@gmail.com",
  footer_address: "Avenue Jugurtha, Tunis, Tunisie",
  footer_facebook: "https://www.facebook.com/profile.php?id=100069291234200",
  footer_instagram: "https://www.instagram.com/yakoo_event/",
  footer_youtube: "https://www.youtube.com/channel/UCLV5_t570clyh7s9R6P3vVA",
  seo_title: "Yakoo Event",
  seo_description: "Yakoo Event : activités de plein air, team building et aventure nature en Tunisie. Réservez en ligne.",
};

export type SiteKey = keyof typeof SITE_DEFAULTS;
