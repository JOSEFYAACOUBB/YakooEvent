# Yakoo Event

Site public (`/`) et administration (`/benyaacoub`) — React, Vite, Supabase, Cloudinary.

## Installation

1. `npm install`
2. Copier `.env.example` en `.env` et remplir les valeurs.
3. `npm run dev`

`npm run check` vérifie les types puis compile.

## Base de données (Supabase → SQL Editor)

Base neuve : exécuter dans l'ordre `supabase/schema.sql`, puis dans `supabase/migrations/` :
`complete_migration`, `add_events_table`, `add_booking_options`, `add_booking_details_to_reservations`,
`create_materiels_bucket`, et **toujours en dernier `security_lockdown`**.

Base existante : exécuter seulement `security_lockdown.sql`.

### Ajouter un administrateur

1. Créer son compte dans Authentication → Users (email confirmé).
2. Ajouter une ligne dans `admin_users` avec le même email, le statut `Actif` et le rôle `Admin` ou `Super Admin`.

Les autres rôles (Éditeur, Modérateur, Lecteur) n'ouvrent pas l'administration.

## Photos

L'administration envoie les photos sur Cloudinary, dossier `yakoo/`. L'envoi est signé par
`api/cloudinary-signature.js`, qui vérifie que l'utilisateur est administrateur.

## Organisation du code

- `src/app/site/` : sections du site public
- `src/app/admin/` : pages de l'administration
- `src/lib/images.ts` : compression et envoi des photos
