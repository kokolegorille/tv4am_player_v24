# FEUILLE DE ROUTE DÉVELOPPEUR — tv4am player v24 (reprise de projet)
Historique complet des lots C7 → C8.11, décisions, pièges, état.

## 0. Prise en main (LIRE EN PREMIER)

### Stack
React 19 + JWPlayer 8 dans un Web Component `<tv4am-player>` (js/tv4am-player.js,
sans shadow DOM — isolation CSS par préfixe `.tv4am-player-root`). SCSS avec
design tokens (css/tokens.scss), i18next (13 langues), webpack. Plugins live
séparés (overlays régie + transcription temps réel) connectés au backend 4VS
(Elixir/Phoenix) via WebSocket. Analytics Matomo.

### Builds (il n'y a PAS de `npm run build`)
```
npm install && npm i dompurify          # une fois
npm run deploy          -> dist/js/tv4am_player.js + dist/css/tv4am_player.css
npm run deploy-plugin   -> scripts/liveScript.js, multiScript.js, pdf.worker.js
npm start / npm run watch / npm run watch-plugin
```
RÈGLE ABSOLUE : toute modif dans `js/plugins/**` (Plugin.js, Poll.js,
FaceWidget.js...) exige `deploy-plugin` EN PLUS de `deploy`. Oublier ce build
(ou le cache CDN) = « mes changements ne marchent pas » (arrivé 2 fois).

### Architecture fichiers clés
```
js/tv4am-player.js                 Web Component racine
js/components/v24/                 UI v24 (VideoStage, HeaderBar, ContextPanel,
                                   PlaylistDrawer, DisclaimerBar, EngagementStats...)
js/components/LiveTranscripts.js   transcription live (3 modes)
js/plugins/live/Plugin.js          overlays régie (synthés, links, polls) + canal
js/plugins/live/Poll.js            sondages (rating + multiple_choice)
js/plugins/components/FaceWidget.js  overlay pause (fiche intervenants)
js/hooks/                          useConfig, usePlaylist, usePlayer, usePhx,
                                   useTranscriptions, useFeatures...
js/services/safeMarkdown.js        SANITIZER CENTRAL (DOMPurify + fallback)
js/config/index.js                 constantes (MAX_TRANSCRIPTS=2000)
css/tokens.scss                    design tokens --p-* (thème clair/sombre L236)
css/overlays.scss                  overlays plugin (variables --overlay-*)
css/styles.scss                    styles legacy + transcriptions + intro
css/components/_*.scss             composants v24
```

### Config par événement (le dist/ est statique, seuls ces fichiers changent)
`playlist.json`, `module_variable.json` (cf. TEMPLATE_module_variable.jsonc),
`css/clientStyles.css` (charte client), `index.html`, `player_iframe_test.html`.

## 1. CHANGELOG PAR LOT

### C7 → C7.4 — Upcoming / countdown / timezone / i18n
- `parseStartDateTime.js` : cascade start_at ISO > PL_Date+PL_Hour+PL_Timezone
  (formats +02:00/+0200/+2/Z/UTC) > heure locale. Instant absolu mondial.
- `UpcomingPoster.js` : countdown j/h/m/s, badge À VENIR, clamp responsive.
- VideoStage : retries playlist 0/5/10/20/30/60s tant que upcoming.
- i18n aligné 33 clés × 13 langues. app.scss migré @import→@use.
- Fix crash `(x && (x.y||"")).toLowerCase()` si null.

### C7.5 → C7.7 — Transcription live (phase 1) + resets
- Reset chapitres/captions/transcriptions au changement d'élément.
- Fenêtre de grâce 1,6s anti-flash JWPlayer à la bascule upcoming→live.
  ⚠ DÉCISION VERROUILLÉE : un auto-play a été ajouté PUIS REVERTÉ à la
  demande (dégradait la bascule). NE PLUS TOUCHER ce mécanisme.
- LiveTranscripts : composant unique, props `variant` ("under"|"in-player")
  + `displayMode`. L'instance dupliquée dans VideoStage (s'affichait en HAUT
  du player) a été SUPPRIMÉE — l'affichage sous le player = onglet
  Transcription du ContextPanel ; dans le player = variant in-player.

### C7.9 → C8.2 — Transcription : les 3 modes + SAGA anti-glissement
3 causes successives du « texte qui glisse », toutes corrigées :
1. Le style de la dernière phrase (gras/fond/padding) changeait les largeurs
   → distinction par COULEUR UNIQUEMENT (historique gris, dernière blanche,
   partial accent).
2. Le moteur ASR RÉÉCRIT le partial en finalisant → le partial vit sur SA
   PROPRE LIGNE (.partial-line) ; le paragraphe ne contient QUE des phrases
   finalisées (append-only stable).
3. `MAX_TRANSCRIPTS = 10` éjectait la plus ancienne en tête après la 10e →
   relevé à **2000** (js/config/index.js), mémoire bornée par le reset C7.5.
Modes paramétrables : `transcript_display_mode` (sous player, défaut "flow")
et `transcript_overlay_display_mode` (in-player, défaut "window") ; valeurs
"flow" / "window" / "lines". Scroll flow via requestAnimationFrame.
Onglet Transcription vide corrigé : visible seulement si L'ÉLÉMENT a
`enableWebSocket: true` (le flag global ne force plus).

### C8 — Audit sécurité (phase 1)
- `safeMarkdown.js` : sanitizer central (DOMPurify si présent, sinon
  fallback strict). Migré partout (plugins, FaceWidget, Summary, Intro,
  DisclaimerBar, Elements title/description).
- `logger.js` créé (gated window.__TV4AM_DEBUG__ / localStorage tv4am:debug)
  — PAS ENCORE CÂBLÉ aux ~309 console.* (chantier O-1).
- npm audit : vulnérabilités restantes = devDependencies uniquement.
  JAMAIS `npm audit fix --force`. Vérif : `npm audit --omit=dev`.

### C8.0 / C8.3 — Engagement + templates
- `EngagementStats.js` (header, à côté du badge) : vues+likes optionnels.
  Config racine : `show_view_count`, `show_like_button`, `stats_api`.
  Contrat API : GET {stats_api}?id= → {views,likes} ; POST /view /like
  /unlike. NE REND RIEN sans stats_api ni sans valeur chargée. Nécessite un
  backend (4VS candidat) — impossible en embed statique pur.
- TEMPLATE_module_variable.jsonc/.json + TEMPLATE_intro.md livrés.

### C8.1 / C8.2 — Mobile / iPhone
- **`playsinline: true` forcé dans createPlayer (usePlayer.js)** — était
  absent ; sans lui iOS passe en plein écran natif → overlays invisibles.
- Bottom sheet playlist : plancher `min(max(var(--p-bottom-sheet-h),320px),100%)`.
- Préfixes -webkit-backdrop-filter, momentum scroll, touch-action.
- Popover ⓘ : en compact, ancré sur la barre entière (plus coupé à droite).
- PlaylistDrawer : fermeture à la sélection (sauf mode épinglé).

### C8.4 — Intro .md thème clair
`.markdown-body.intro` réécrit avec les variables de THÈME (`--p-text`,
`--p-text-muted`, `--p-accent`, `--p-border`) au lieu de couleurs fond-sombre
en dur (invisible en thème clair). Bascule auto via data-theme.

### C8.5 → C8.8 — Overlays design (synthé, rating, questions)
- Variable unique `--overlay-accent` (fallback --active) + `--overlay-accent-text`
  : UN SEUL endroit pour recolorer tous les overlays.
- **Lower third (synthé)** — design final après itérations :
  `parseSynthe()` dans Plugin.js parse le champ Link régie :
  `[logo:URL]` optionnel + ligne 1 = NOM + lignes suivantes = FONCTION
  (ou séparateur " | "). Rendu : [logo fond ACCENT (modif finale utilisateur)]
  + nom en bloc plein accent + fonction fond blanc texte
  `color-mix(in srgb, var(--overlay-accent) 80%, black)` (lisibilité auto
  multi-clients). Casse laissée telle que saisie. Animation d'entrée.
  ⚠ L'utilisateur a remis le logo sur fond ACCENT (pas blanc) — c'est son
  état de référence actuel.
- **Polls** : multiple_choice passé de debug à PROD (choix unique = vote
  immédiat ; multiple = cases + bouton Valider) ; vote via
  `channel.push("vote", {id, value})` sur le canal Phoenix live (value = id
  ou tableau d'ids — CONTRAT BACKEND À CONFIRMER côté 4VS pour le tableau).
  ThankYou stylé, surchargeable via settings.thank_you_label. BasePoll
  inconnu = ne rend rien. Typo Inter, arrondis sobres (4px/3px).
  `show_as_pie` / `hide_live_results` transportés mais PAS exploités
  (résultats live = futur lot 4VS).
- Retrait d'un hover à gradient codé en dur (#4a657d).

### C8.9 — Fix control bar JWPlayer (BLOQUANT LIVE)
`.transcriptions--in-player` masquait la barre de contrôle : `pointer-events:
none` (affichage passif, les clics traversent) + `bottom: 56px` desktop /
`48px` mobile (au-dessus de la zone control bar).
⚠ Incident : un str_replace interrompu avait CORROMPU styles.scss (sélecteur
supprimé) et le package livré était cassé — réparé et revalidé. Leçon :
toujours revalider le fichier COMPLET après édition, jamais livrer sans le
validateur SCSS.

### C8.10 — Overlay pause (Template A institutionnel)
FaceWidget/widget-content refait : Inter, plus de marges/couleurs en dur
(margin-left:307px, #1C77C3 supprimés), fiche photo+nom+rôle accent+filet,
vignettes sobres (active = contour accent), bouton stylé.
Garde-fou anti-doublon : si `face.role === face.name` (casse/espaces
ignorés), le rôle est masqué. CAUSE RACINE côté 4VS (champ role rempli avec
le nom) — à corriger à la source.

### C8.11 — Audit final sécurité (ce jour)
- 5 `window.open` sécurisés (`noopener,noreferrer`) — anti reverse
  tabnabbing (FaceWidget, Plugin live x2, Plugin multi x2).
- Synthes.js : `marked.parse` brut remplacé par `renderMarkdown` sanitizé
  (dernier point d'injection non couvert).
Cf. RAPPORT_AUDIT_FINAL.md pour le détail complet.

## 2. PIÈGES CONNUS (à ne pas redécouvrir)
1. **Deux builds** : plugins → `deploy-plugin` obligatoire. Cache CDN à
   invalider (scripts/liveScript.js, dist/css, dist/js).
2. **Jamais de `*/` dans un commentaire SCSS** (un `--var-*/` a cassé le
   build prod). Utiliser le validateur SCSS avant toute livraison.
3. Bascule upcoming→live : NE PAS toucher (grâce 1,6s, pas d'auto-play).
4. `npm audit fix --force` INTERDIT (rétrograde webpack-dev-server).
5. `useCameraSwitch` : retries setTimeout sans cleanup — bénin, validé prod,
   ne pas « corriger ».
6. Import `LivePluginTranscripts` inutilisé dans VideoStage — gardé pour
   retour arrière, ne pas s'en étonner.
7. `css/markdown-styles.css` = fichier MORT (importé nulle part).
8. CloudFront : playlist.json max-age 300 + invalidation obligatoires pour
   la bascule upcoming→live. socketUrl en wss:// prod.
9. Les tabs "auto" du panneau : resolveFlag(flag, hasData, isDeclared) —
   false→jamais, true→toujours, "declared"→si champ déclaré, sinon hasData.

## 3. CHANTIERS OUVERTS (backlog priorisé)
| # | Chantier | Côté | Priorité |
|---|---|---|---|
| 1 | Module 4VS « live polls » : persistance votes + agrégats + broadcast résultats + vue régie (le player envoie déjà) | 4VS | Moyen terme |
| 2 | Champ `role` dupliqué à corriger à la source (garde-fou player en place) | 4VS | Moyen terme |
| 3 | Formulaire overlay : 3 champs dédiés Nom/Fonction/Logo | 4VS | Moyen terme |
| 4 | O-1 : câbler logger sur les ~309 console.* | Player | Moyen terme |
| 5 | O-2 : lazy-load pdfjs-dist | Player | Entretien |
| 6 | Nettoyage code commenté (~300 l.) + markdown-styles.css | Player | Entretien |
| 7 | Backend stats vues/likes (contrat API dans BATCH_C8.0) | 4VS | Si activation |
| 8 | Page compagnon interactive (cf. REPRISE_APP_COMPANION.md) | Nouveau | À cadrer |
| 9 | En-têtes sécurité infra (CSP, nosniff) sur pages watch | Infra | Court terme |

## 4. PROCÉDURE DE LIVRAISON (rappel)
1. Modifier le code · 2. Valider SCSS (validateur anti-`*/`) et JS ·
3. `npm run deploy` (+ `deploy-plugin` si plugins) · 4. `aws s3 sync` selon
PROCEDURE_S3_COMPLETE.md (VTT en text/vtt, bundle versionné /v24/ immutable,
playlist.json max-age 300) · 5. Invalidation CloudFront (signée us-east-1
quelle que soit la région du bucket) · 6. Test réel (desktop + iPhone).
