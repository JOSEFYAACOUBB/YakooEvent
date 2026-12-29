import { BarChart2, Box, CalendarCheck, Globe, Home, Mail, Settings, Wallet, type LucideIcon } from "lucide-react";
import type { Page } from "./shared";

/** Le menu : huit rubriques. Les pages d'une même rubrique sont des onglets en haut de l'écran. */
export const SECTIONS: { title: string; icon: LucideIcon; pages: Page[] }[] = [
  { title: "Accueil", icon: Home, pages: ["dashboard"] },
  { title: "Réservations", icon: CalendarCheck, pages: ["reservations", "calendar"] },
  { title: "Messages et avis", icon: Mail, pages: ["messages", "reviews"] },
  { title: "Finances", icon: Wallet, pages: ["finances"] },
  { title: "Statistiques", icon: BarChart2, pages: ["stats"] },
  { title: "Mon site", icon: Globe, pages: ["activities", "packs", "gallery", "content", "booking", "faq"] },
  { title: "Matériel et contacts", icon: Box, pages: ["materiel", "contacts"] },
  { title: "Réglages", icon: Settings, pages: ["users", "settings"] },
];
export const sectionOf = (page: Page) => SECTIONS.find(s => s.pages.includes(page));

/** Ce que l'on peut chercher : une action en mots simples, la page, et une partie précise de cette page. */
export const TASKS: { label: string; words: string; page: Page; part?: string }[] = [
  { label: "Ajouter une réservation", words: "nouvelle créer client booking", page: "reservations", part: "nouvelle" },
  { label: "Confirmer ou annuler une réservation", words: "statut motif email", page: "reservations" },
  { label: "Télécharger la liste des réservations", words: "pdf excel export imprimer", page: "reservations" },
  { label: "Voir le calendrier", words: "date planning événement jour", page: "calendar" },
  { label: "Lire les messages", words: "contact client répondre", page: "messages" },
  { label: "Publier un avis client", words: "témoignage note étoiles", page: "reviews" },
  { label: "Ajouter une dépense ou un crédit", words: "argent payer dette transaction facture", page: "finances", part: "depense" },
  { label: "Voir mes crédits à payer", words: "dette rappel argent", page: "finances" },
  { label: "Voir les graphiques", words: "statistiques chiffres courbes revenus visiteurs", page: "stats" },
  { label: "Ajouter ou modifier une activité", words: "photo jeu âge description", page: "activities" },
  { label: "Changer un prix ou un pack", words: "tarif silver gold platinum", page: "packs" },
  { label: "Ajouter des photos de sorties", words: "galerie album image événement", page: "gallery" },
  { label: "Remplir la carte des repas", words: "menu plat manger prix nourriture", page: "content", part: "Carte des repas" },
  { label: "Changer le téléphone, l'adresse ou l'email", words: "pied de page facebook instagram youtube footer", page: "content", part: "Footer" },
  { label: "Changer la première photo ou le slogan", words: "accueil titre hero bannière", page: "content", part: "Hero" },
  { label: "Changer les photos du site", words: "image", page: "content", part: "Images du site" },
  { label: "Traduire un texte", words: "anglais arabe langue traduction", page: "content", part: "Traductions" },
  { label: "Modifier la page « Préparez votre journée »", words: "sac pluie heure arrivée sécurité", page: "content", part: "Préparer sa journée" },
  { label: "Modifier les pages légales", words: "cgv confidentialité mentions", page: "content", part: "Pages légales" },
  { label: "Limiter le nombre de personnes par jour", words: "options formulaire complet maximum", page: "booking" },
  { label: "Modifier les questions fréquentes", words: "faq réponse", page: "faq" },
  { label: "Gérer le matériel", words: "équipement stock location", page: "materiel" },
  { label: "Trouver un contact", words: "carnet fournisseur partenaire téléphone", page: "contacts" },
  { label: "Gérer l'équipe et les accès", words: "utilisateur admin suspendre", page: "users" },
  { label: "Changer mon mot de passe", words: "compte paramètres sécurité", page: "settings" },
];
