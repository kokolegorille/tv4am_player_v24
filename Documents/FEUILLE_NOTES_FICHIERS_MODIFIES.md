# FEUILLE DE NOTES DEV — Fichiers modifiés (tv4am player v24)
Vue PAR FICHIER (complète la FEUILLE_DE_ROUTE_DEV.md qui est vue par lot).
Source : les guides BATCH_*.md rédigés à chaque livraison — pas de diff
automatique possible (je n'ai pas le code d'avant-projet en référence,
seulement l'état final PROD-READY). Si un doute subsiste sur une ligne
précise, le code du bundle fait foi ; demande-moi de le montrer.

Légende : 🆕 nouveau fichier · ✏️ fichier existant modifié

---

## JavaScript — composants v24 (`src/js/components/v24/`)

### ✏️ `VideoStage.js`
Le fichier le plus touché du projet. Historique :
- C7.1 : label "débutera dans" upcoming.
- C7.4 : rechargement playlist robuste (retries) à la bascule upcoming→live.
- C7.5 : fenêtre de grâce anti-flash JWPlayer (1,6s) + branchement
  `show_transcript_overlay`. **NE PLUS AJOUTER D'AUTO-PLAY ICI** (tenté en
  C8.0, reverté en C8.1 sur demande — mécanisme fragile, à laisser tel quel).
- C8.0 : (tentative auto-play, revertée juste après).
- C8.1 : suppression de l'instance `<LiveTranscripts>` dupliquée (elle
  s'affichait en HAUT du player, doublon avec l'overlay bas) + revert de
  l'auto-play.
- C7.9 : lecture des paramètres `transcript_display_mode` /
  `transcript_overlay_display_mode`.

### ✏️ `ContextPanel.js`
- C7.2 : simplification `pickAutoDefaultTab`.
- C8.0 : l'onglet Transcription en live n'est visible que si l'ÉLÉMENT a
  `enableWebSocket:true` (avant : un flag global forçait l'onglet même vide).
- C8.1 : transmission du `displayMode` à l'onglet Transcription.

### ✏️ `PlayerLayout.js`
- C7.2 : reset de l'onglet actif du panneau au changement d'élément.

### ✏️ `UpcomingPoster.js`
- C7.1 : réécriture wording ("À venir", "[Titre] débutera dans", countdown).

### ✏️ `HeaderBar.js`
- C8.0 : montage du composant `EngagementStats` dans le cluster meta, à
  côté du badge LIVE/VOD.

### 🆕 `EngagementStats.js`
- C8.0 : compteur de vues + bouton J'aime, optionnels (`show_view_count`,
  `show_like_button`, `stats_api`). Ne rend rien sans config.
- C8.3 : correctif du "0" orphelin (ne s'affiche plus tant qu'aucune valeur
  n'est chargée depuis l'API).

### ✏️ `PlaylistDrawer.js`
- C8.2 : le tiroir se ferme après sélection d'un élément (sauf mode épinglé
  desktop).

### ✏️ `DisclaimerBar.js`
- C8 : passage au sanitizer `renderMarkdown` (audit sécurité).

---

## JavaScript — composants transverses (`src/js/components/`)

### ✏️ `LiveTranscripts.js`
Composant central de la transcription live, saga en plusieurs actes :
- C7.5 : 4 lignes sous le player, dernière phrase en gras.
- C7.6 : passage en texte continu + prop `variant` ("under"/"in-player").
- C7.9 : les 3 modes (`flow`/`window`/`lines`) + scroll corrigé via rAF.
- C8.1 : rendu anti-glissement définitif — le paragraphe ne contient QUE des
  phrases finalisées (stables), le texte en cours d'arrivée (partial) vit
  sur SA PROPRE LIGNE. C'est la version actuelle, ne pas revenir en arrière
  sur ce principe (cause racine du bug de glissement, longuement diagnostiqué).

### ✏️ `Network.js`
- C7.5 : reset des transcriptions/traductions au changement d'élément.

### ✏️ `Summary.js`, `Intro.js`
- C8 : passage au sanitizer `renderMarkdown`.

### ✏️ `Elements.js`
- C8.0 : sanitization de `title`/`description` (issus de la playlist, donc
  potentiellement non fiables) via `renderHtml`.

### ✏️ `Synthes.js`
- Audit final : `marked.parse` brut remplacé par `renderMarkdown` — c'était
  le DERNIER point d'injection HTML non sanitizé du projet.

---

## JavaScript — services (`src/js/services/`)

### 🆕 `safeMarkdown.js`
- C8 : SANITIZER CENTRAL du projet (DOMPurify si dispo, sinon fallback
  strict maison). Tout rendu HTML depuis du contenu externe (playlist,
  overlays, synthés) doit passer par ici (`renderMarkdown`/`renderHtml`).

### 🆕 `logger.js`
- C8 : logs gated par `window.__TV4AM_DEBUG__` ou `localStorage
  tv4am:debug`. PAS ENCORE câblé aux ~309 `console.*` du projet (chantier
  ouvert O-1, non bloquant).

### 🆕 `parseStartDateTime.js`
- C7 : parsing de la date/heure de démarrage (PL_Date+PL_Hour, puis étendu
  en C7.4 pour gérer `PL_Timezone` et `start_at` ISO 8601).

### ✏️ `i18n.js`
- C7.4 : traductions des clés upcoming + timeline-help (13 langues).

---

## JavaScript — hooks (`src/js/hooks/`)

### ✏️ `usePlayer.js`
- C8.1 : `playsinline: true` forcé dans le setup JWPlayer. Correctif majeur
  iPhone (sans lui, iOS passe en plein écran natif au play → tous les
  overlays HTML deviennent invisibles).

### ✏️ `usePhx.js`
- C8 : `closeSocket` déconnecte réellement le socket (fuite corrigée).

### ✏️ `useExtendedPlayer.js`
- C7.5 : reset robuste des chapitres/captions même si `tracks` est
  absent/non-array.

---

## JavaScript — config (`src/js/config/`)

### ✏️ `index.js`
- C8.2 : `MAX_TRANSCRIPTS` relevé de 10 à 2000. C'ÉTAIT LA CAUSE RACINE du
  glissement de texte "après un certain temps" (au-delà de 10 phrases, la
  plus ancienne était éjectée en tête → re-wrap de tout le paragraphe).
  Mémoire bornée par le reset au changement d'élément (C7.5).

---

## JavaScript — plugins live (`src/js/plugins/live/`)

### ✏️ `Plugin.js`
Le fichier plugin le plus touché — TOUJOURS nécessiter `deploy-plugin` :
- C7.5/C7.6 : rendu subtitle in-player (tenté puis restauré à l'original).
- C8 : sanitization des overlays régie via `renderMarkdown`.
- C8.5 : nouvelle structure du face-link (logo optionnel + body).
- C8.6 : `parseSynthe()` — parsing du champ Link régie en nom/fonction/logo
  (conventions `[logo:URL]` + saut de ligne ou `|`), SANS modifier le
  formulaire régie existant.
- Audit final : 2× `window.open` sécurisés (`noopener,noreferrer`).

### ✏️ `Poll.js`
- C8.5 : passage du `multiple_choice` de DEBUG (dump JSON brut) à PROD
  (choix unique = vote immédiat, choix multiple = cases + bouton Valider).
  `ThankYou` personnalisable via `settings.thank_you_label`. Le vote part
  sur `channel.push("vote", {id, value})` — contrat backend à confirmer
  côté 4VS pour le cas tableau (choix multiple).

---

## JavaScript — plugins VOD (`src/js/plugins/multi/`)

### ✏️ `Plugin.js`
- C8 : sanitization via `renderMarkdown`.
- C8.12 : deux correctifs — (1) markup des face-links aligné sur la
  structure CSS du lower third (régression que j'avais introduite en ne
  mettant à jour que le plugin live) ; (2) AJOUT du support du type
  `"synthe"` en VOD, qui n'existait pas avant (les synthés étaient rendus
  en overlay-link générique, sans le style vMix).
- Audit final : 2× `window.open` sécurisés.

⚠ Ce plugin est distinct du plugin live — un changement dans l'un n'implique
pas l'autre, mais TOUS deux nécessitent `deploy-plugin`.

---

## JavaScript — plugins composants partagés (`src/js/plugins/components/`)

### ✏️ `FaceWidget.js` (overlay pause : fiche intervenant/sponsor)
- C8 : sanitization via `renderMarkdown`.
- C8.10 : refonte complète du style (Template A "institutionnelle") +
  garde-fou anti-doublon (masque le rôle si identique au nom — bug de
  données côté 4VS à corriger à la source, ceci est un palliatif player).
- Audit final : `window.open` sécurisé.

### 🆕 `SyntheContent.js`
- C8.12 : composant partagé (parseur + rendu du lower third), utilisé par
  le plugin VOD. Le plugin LIVE garde volontairement sa propre copie inline
  (code de prod validé, non touché pour éviter tout risque) — dette
  technique DRY assumée, à traiter dans un lot d'entretien.

---

## CSS (`src/css/`)

### ✏️ `styles.scss`
Fichier très sollicité (transcription + intro) :
- C7.5→C7.9 : styles de la transcription sous le player (les 3 modes).
- C8.0 : mise en avant par COULEUR SEULE (jamais de gras/italique — cause
  du glissement).
- C8.1 : classes `transcript-line` génériques (modes window/lines).
- C8.3/C8.4 : styles `.markdown-body.intro` — d'abord en couleurs fixes
  (invisible en thème clair), puis corrigé en variables de THÈME
  (`--p-text` etc.) qui basculent automatiquement clair/sombre.
- C8.9 : fix critique — l'overlay transcription in-player masquait la barre
  de contrôle JWPlayer (`pointer-events:none` + remontée au-dessus de la
  control bar). ⚠ Un incident d'édition a corrompu ce fichier à ce lot
  (sélecteur supprimé par erreur) — réparé et revalidé le jour même.

### ✏️ `overlays.scss`
Le fichier CSS le plus touché du projet (tous les overlays régie) :
- C7.5/C7.6 : style overlay-link, z-index, responsive, nettoyage.
- C8.1 : préfixes `-webkit-`, position mobile.
- C8.5→C8.8 : refonte complète — variable unique `--overlay-accent`,
  lower third façon vMix (plusieurs itérations avec l'utilisateur pour
  matcher fidèlement sa référence), rating et sondages restylés (typo
  Inter, arrondis sobres), `color-mix()` pour la lisibilité automatique du
  texte de fonction sur fond blanc.
- C8.9/C8.10 : Template A de l'overlay pause (fiche institutionnelle).
- C8.12 : responsive overlay pause sur iPhone.

### ✏️ `_header-bar.scss`
- C8.0 : styles du composant `EngagementStats` (pills vues/likes).

### ✏️ `_layout.scss`
- C8.1 : plancher de hauteur du bottom sheet mobile (`min(max(80%,320px),
  100%)` — avant, sans métadonnées, le tiroir playlist devenait minuscule
  sur iPhone) + règles tactiles (`touch-action`, momentum scroll).

### ✏️ `_disclaimer-bar.scss`
- C8.2 : le popover ⓘ s'ancre sur la barre entière en mode compact (avant,
  il débordait à droite du player sur mobile).

### ✏️ `_states.scss`
- C7.1 : typo harmonisée pour la nouvelle structure upcoming.

### ✏️ `app.scss`
- C7.1 : migration `@import` → `@use`.
- C7.3 (correctif) : collision de namespace Sass entre deux fichiers nommés
  "layout" (`components/_layout.scss` et `_layout.scss` racine) — résolue
  par des alias `as components-layout` / `as root-layout`.

---

## Fichiers de configuration / templates (racine du package)

### 🆕 `TEMPLATE_module_variable.jsonc`
Référence commentée de TOUTES les options du module_variable (racine +
bloc features). Ne pas déployer tel quel (commentaires = JSON invalide).

### 🆕 `TEMPLATE_module_variable.json`
Config JSON stricte prête à copier, cas type "live avec transcription".

### 🆕 `TEMPLATE_intro.md`
Modèle de fichier intro (.md) réutilisable par langue.

---

## Fichiers NON modifiés mais notés lors de l'audit (pour info dev)
- `css/markdown-styles.css` : fichier MORT (importé nulle part). Repéré,
  jamais supprimé (hors scope, aucun gain fonctionnel immédiat). Nettoyage
  possible en lot d'entretien.
- `js/hooks/useCameraSwitch.js` : retries `setTimeout` sans cleanup à
  l'unmount. Bénin (tout en try/catch), validé en prod, VOLONTAIREMENT non
  touché — ne pas "corriger" sans raison.
- Import `LivePluginTranscripts` dans `VideoStage.js` : devenu inutilisé
  après C7.6, gardé pour permettre un retour arrière facile.

---

## Rappel build (à chaque changement listé ci-dessus)
- Tout ce qui est dans `src/css/` et la plupart de `src/js/components/` +
  `src/js/hooks/` + `src/js/services/` → `npm run deploy`.
- Tout ce qui est dans `src/js/plugins/**` (live, multi, components partagés
  comme FaceWidget/SyntheContent/Poll) → `npm run deploy-plugin` EN PLUS.
- Après tout déploiement : invalidation CloudFront (le cache a été la
  cause de plusieurs "mes changements n'apparaissent pas" au cours du
  projet — cf. FEUILLE_DE_ROUTE_DEV.md § pièges connus).
