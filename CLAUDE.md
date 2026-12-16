# ELORN GEL — Contexte projet

## Qui je suis / contexte
Romuald est Responsable Logistique chez ELORN GEL (AUDACIER holding), vente de
surgelés à domicile à Ploudiry/Plouédern (Finistère). Il n'est **pas
développeur de métier** — explique chaque étape technique simplement, donne
des commandes Terminal précises et complètes (pas de raccourcis supposant des
connaissances déjà acquises).

## Stack technique
- Frontend : React + Vite + Tailwind CSS v4
- Backend/BDD : Supabase (Postgres + Storage pour les photos, Auth, Edge
  Functions)
- Dépôt : GitHub privé `Elorngel/Elorn-gel`
- Déploiement : Vercel, connecté à GitHub (push = mise en ligne automatique)
- Emails transactionnels : Resend, via une Supabase Edge Function

## Direction design
Volontairement à l'opposé des codes visuels "IA générique" (pas de fond
crème + serif + terracotta, pas de pilules ou d'icônes rondes pastel). Palette :
vert forêt / pierre / brique, coins carrés, typographie condensée façon
étiquette de commerçant (Bebas Neue + Public Sans + Roboto Condensed).

## Habitudes de travail
- Romuald travaille depuis deux machines (PC Windows + Mac), synchronisées via
  git. Sur Mac, le Terminal s'authentifie sous un autre compte GitHub que
  celui qu'il utilise réellement — **toujours utiliser GitHub Desktop pour
  les opérations Git sur Mac**, jamais le Terminal.
- Quand il dit "on push", lui donner directement le bloc de commandes complet
  (`git status`, `git add .`, `git commit -m "..."`, `git push`) sans détailler
  chaque étape séparément.
- Toujours vérifier que le code compile (`npm run build`) avant de considérer
  une tâche terminée.
- L'admin (`/admin`) est la source de vérité pour la config du site — éviter
  de coder en dur des valeurs qui devraient être des réglages Supabase.
- Ne jamais committer de fichiers sensibles — `.gitignore` à jour dès le début.

## État d'avancement (au 17/09/2026)

**Fait** : catalogue complet, double prix livraison/retrait, créneaux,
panier + commande sans paiement en ligne, promotions (taux % OU prix promo,
colonnes `taux_promo`/`prix_promo`, avec dates de début/fin incluses
`promo_debut`/`promo_fin` — logique centralisée dans `src/lib/pricing.js` :
`getPromoStatus`/`isPromoActive`), variantes de
conditionnement, logos fournisseurs (avec option fond blanc par fournisseur),
modes de cuisson (Four/Poêle/Airfryer/Friteuse/Micro-ondes : durée en plage
possible "10-15 min", réglage en °C (four, airfryer, friteuse), en W
(micro-ondes) ou en texte "feu doux/moyen/vif" (poêle), plusieurs étapes
possibles "5 min à feu vif puis 10 min à feu moyen" ; cases "Décongélation
préalable nécessaire" / "Sans décongélation préalable"), admin complet, **liens Facebook/Instagram** (réglables dans l'admin → Réglages du site, colonnes `lien_facebook`/`lien_instagram`, affichés via `SocialIcon.jsx` dans le bandeau du haut et le pied de page), **zone de livraison** (admin → onglet « Zone de livraison » : liste des communes cochées dans `parametres_site.zone_livraison` ; liste des communes et codes postaux dans `src/data/communesZone.js`, contrôle dans `src/lib/zoneLivraison.js` appelé par `CartPage` : le code postal est vérifié, et le nom de la ville quand le code est partagé avec une commune non desservie ; liste vide = aucune restriction), **photo vitrine au format fixe 16:9** (+ bouton « Choisir une photo déjà sur le site » : copie côté stockage d'une photo produit, `ExistingPhotoPicker.jsx` / `copySiteImage` — surtout ne pas faire pointer deux champs vers le même fichier, le nettoyage à chaque changement supprimerait l'autre) (même cadre dans l'éditeur admin et sur le site, `Hero.jsx` + `PhotoEditorModal aspect`), **déstockage** (case + prix sur la fiche produit admin → rubrique « Déstockage » du menu, route `#destockage`, colonnes `en_destockage`/`prix_destockage`, logique dans `src/lib/pricing.js`, passe avant la promo), **adresse de livraison** (adresse/code postal/ville demandés en mode
Livraison, colonnes `adresse_livraison`/`code_postal`/`ville` de `commandes`).
**Calendrier admin à heures libres** (05/11/2026, `CalendarPanel.jsx`, `supabase-horaires-plages.sql` appliqué) :
plages d'heures en minutes depuis minuit. `parametres_site.horaires_semaine` = { retrait: { "1": [[510,720],[840,1050]] },
livraison: {…} } (semaine type, lundi=1…vendredi=5) ; `horaires_jours` = { "AAAA-MM-JJ": { retrait: [...], livraison: [] } }
([] = fermé ; un service absent = semaine type). Retrait : plages découpées en créneaux de 30 min ; livraison : chaque
plage = un créneau (défaut matin 9-12 / midi 12-14 / après-midi 14-18, `PLAGES_DEFAUT`). Logique dans `pickupSlots.js`
(`plagesPourDate`, `creneauxPourDate`, `getDatesDisponibles`) ; anciens réglages (`jours_fermes`,
`creneaux_indisponibles`, `horaires_speciaux`) lus tant que les nouvelles colonnes sont vides, vidés à l'enregistrement.
**Carte Privilège** (07/11/2026, `supabase-privilege.sql`) : carte annuelle à 39 € vendue hors site (AUCUNE publicité sur le
site) = livraison offerte 1 an. L'admin coche « Privilège » + date d'achat dans l'onglet Clients (`ClientsPanel.jsx`,
fonction SQL `definir_privilege` réservée aux admins ; colonne `clients.privilege_debut`, non modifiable par le client).
Valable jusqu'à la veille du même jour l'année suivante (`finPrivilege`/`privilegeActif` dans `calculCommande.js`,
paramètre `livraisonOfferte` de `calculerCommande`) ; appliqué par le panier ET `passer-commande`, minimum de livraison
inchangé ; `commandes.privilege` affiché dans l'admin, le bon imprimé, Mon compte et les emails. Pas appliqué aux
commandes saisies par un admin. **Produits exclus des codes promo** (16/11/2026, `supabase-sans-code-promo.sql`) : case « Exclu des codes promo » dans la
Fiche produit de l'admin (`produits.sans_code_promo`) ; le code du client ne s'applique pas à ces produits et ils ne comptent
pas pour le minimum du code (`baseCode`, `produitsSansCode`, `codeSansProduit` dans `calculCommande.js`, panier ET
`passer-commande`). Utilisé pour le colis Black Week (-30 %, non cumulable avec BIENVENUE10). Les bons d'achat ne sont
pas concernés. `usePrixPanier` lit toutes les colonnes (`*`) pour qu'une nouvelle colonne ne casse jamais le panier.
**Un seul avantage par commande** (06/11/2026) : code promo et bon d'achat ne se cumulent
pas, le plus avantageux est appliqué (`avantageEcarte`), l'autre n'est pas consommé.
**Alcool et minimum de livraison** (01/11/2026, `supabase-alcool-minimum.sql`) : case « Boisson alcoolisée » sur la
fiche admin (`produits.alcool`) → mentions légales (`MentionAlcool.jsx` : carte, fiche, panier, pied de page, CGV
art. 2) et achat réservé aux 18 ans et plus (date de naissance du compte, `estMajeur`). Minimum de commande en
livraison réglable dans l'admin → Réglages du site (`parametres_site.minimum_livraison`, 30 € ; sur les produits hors
frais, avant code et bon ; `manqueLivraison`, CGV art. 4 automatique). Contrôlés dans le panier ET par `passer-commande`
(commandes saisies par un admin non bloquées). Le test `scripts/test-commandes.mjs` compte 19 vérifications.
**Plusieurs rayons par produit** (30/10/2026) : rayon principal + colonne `produits.autres_rayons` (liste de
{categorie, sous_categorie}, `supabase-autres-rayons.sql`) ; réglage « + autre rayon » dans le tableau admin
(`AutresRayons.jsx`), logique dans `src/lib/rayons.js` (renommage/suppression d'un rayon répercutés).
**Recherche sans accents** (30/10/2026) : `src/lib/texte.js` (`correspond`) pour le site et les recherches de l'admin.
**Vraies adresses de pages pour Google** (28/10/2026) : fini les « # ». Pages : `/`, `/catalogue`, `/promotions`,
`/destockage`, `/petits-formats`, `/rayon/<rayon>[/<sous-rayon>]`, `/produit/<nom>-<8 premiers caractères de l'id>`,
`/recherche/<texte>`, `/panier`, `/mon-compte`, `/parrainage[/<CODE>]`, `/cgv`, `/cgu`, `/mentions-legales`,
`/confidentialite`, `/admin`, `/admin/roue` (`src/lib/adresses.js` ; navigation sans rechargement `src/lib/navigation.js`,
les `<a href="/…">` sont interceptés dans `App.jsx` ; anciens liens en « # » convertis automatiquement). Titre, résumé,
adresse officielle et « noindex » par page : `useSeo` (`src/lib/seo.js`). Après chaque `npm run build`,
`scripts/generer-seo.mjs` (postbuild) fabrique `dist/sitemap.xml` (~310 pages) et les redirections 301 des
anciennes adresses PrestaShop (`scripts/anciennes-adresses.txt`) dans `dist/.htaccess`.
Audit du 28/10/2026 : admin et roue chargés à la demande (`lazy` dans App.jsx) ; pages hors bontin.fr marquées
« noindex » ; hébergeur des textes légaux choisi selon l'adresse (`avecHebergeur` dans legalContent.js) ;
Content-Security-Policy dans `public/.htaccess` (testée avec Apache, à compléter si on ajoute un service externe).
Test de non-régression des commandes : `scripts/test-commandes.mjs` (vérifications sur la vraie base, nettoie
ses données ; lancer avec la clé service_role en variable d'environnement, voir l'en-tête du fichier).
**Prix à venir** (09/12/2026, `supabase-prix-programmes.sql`) : onglet admin « Prix à venir » (`PrixProgrammesPanel.jsx`) pour programmer un
nouveau prix (fiche produit et/ou conditionnement) à une date ; table `prix_programmes`, fonction `appliquer_prix_programmes()` lancée
par pg_cron toutes les heures à h05 (heure de Paris pour la date) ; ancien prix gardé ; liste collée « code article ; prix ».
**« Retrait » devient « Drive »** (09/12/2026, décision de Romuald) : seuls les TEXTES affichés changent (site, admin, emails,
CGV, SEO, kit de janvier) ; la valeur interne reste `mode = 'retrait'` (commandes, codes, calendrier, `dispo_retrait`…).
Textes réglés dans l'admin à changer à la main (hero, fêtes, Black Friday). **Mode Retrait par défaut** (26/10/2026) : le site s'ouvre en Retrait (bouton en premier), le choix Livraison est
retenu sur l'appareil (`PriceModeContext`, clé `bontin-mode`) ; en Retrait, la carte et la fiche produit montrent
d'office le plus petit conditionnement (le moins cher) disponible au retrait, en Livraison celui coché « par
défaut » (`getVarianteAffichee` dans `pricing.js`).
**Mode maintenance** (22/10/2026) : case « Site en maintenance » en haut de l'admin (`MaintenancePanel`
dans `AdminPage.jsx`, colonnes `en_maintenance`/`message_maintenance`, `supabase-maintenance.sql`) ; les
visiteurs voient `MaintenancePage.jsx` (« On revient très vite » + téléphone), les admins connectés voient le
site avec un bandeau rouge ; `#admin` reste accessible. Réglages relus à chaque changement de page (`rafraichir`).
**Préparation de la bascule (23/10/2026)** : anciennes adresses PrestaShop redirigées vers la page
équivalente (`src/lib/anciennesAdresses.js`, appelé au chargement dans `App.jsx` ; 128 fiches produit
retrouvées par ressemblance du nom, rayons par table de correspondance, sinon recherche ou accueil) ;
`vercel.json` (toutes les adresses servent le site + en-têtes de sécurité) ; `public/robots.txt` et
`sitemap.xml`. Fonction `send-order-emails` sécurisée : reçoit seulement `commandeId`, relit la commande,
vérifie propriétaire/admin, un seul envoi (`commandes.email_envoye_le`, `supabase-emails-commande.sql`),
email client = adresse du compte (ou celle de la commande si saisie par un admin).
**Codes promo et parrainage (23/10/2026)** : les commandes passent par la fonction serveur
`passer-commande`, qui recalcule tout (prix, code, bon) avec le module partagé
`supabase/functions/_shared/calculCommande.js` (aussi importé par `src/lib/pricing.js` et `CartPage` : une
seule règle de prix pour le site et le serveur ; le panier lit les prix à jour via `usePrixPanier`).
Codes promo : table `codes_promo` (admin → onglet « Offres », `OffresPanel.jsx`), vérifiés par la fonction
SQL `verifier_code_promo`, 1 fois par compte, sur les produits hors livraison ; en % OU en montant fixe € OU livraison offerte
(`codes_promo.livraison_offerte`, `supabase-codes-livraison.sql`, 12/11/2026 : frais à 0 en livraison, `commandes.livraison_offerte_code`,
`livraisonParCode`/`codeApplique`) (`codes_promo.montant`, `supabase-codes-montant.sql`, 10/11/2026),
avec minimum de commande facultatif (`minimum_commande`, sous le minimum le code n'est ni appliqué ni consommé) et
mode facultatif (`codes_promo.mode` = retrait | livraison | vide = les deux, `supabase-codes-mode.sql`, `codeMauvaisMode`) ;
non cumulables avec un bon (voir « Un seul avantage ») ; code BIENVENUE10 (-10 %, 50 utilisations). Parrainage : `clients.code_parrain` (créé automatiquement) /
`parrain_id`, code saisi à la création du compte (`creer-compte`, garde-fou même téléphone/adresse) ou lien
`#parrainage/CODE` ; bons dans `bons_achat` (25 €, dès 30 € de produits, 1 mois, réglables dans Offres) ; le
bon du parrain est créé par le déclencheur SQL `recompenser_parrain` quand la 1re commande ≥ minimum du
filleul passe en « Livrée » ; juste après, `useOrders.updateStatus` appelle la fonction `avis-bon-parrain`, qui
envoie l'email « merci pour votre parrainage » au parrain (une fois par bon, `bons_achat.email_envoye_le`,
`supabase-email-bon-parrain.sql`, gabarit `emailBonParrain`). Minimum du parrainage passé à 30 € le 06/11/2026. Pastilles en pied de page (`PastillesParrainage.jsx`), page `#parrainage`.
SQL : `supabase-offres.sql` (appliqué) ; `supabase-verrou-commandes.sql` à appliquer APRÈS la mise en ligne.
**Tournées des commerciaux** (12/11/2026, ADMIN SEULEMENT, rien côté client pour l'instant) : onglet « Tournées »
(`TourneesPanel.jsx`, table `tournees` commercial/jour/lieu/communes[], `supabase-tournees.sql`) ; commerciaux Julien,
Fabrice, Gilles, Dominique (`COMMERCIAUX` dans `src/lib/tournees.js`). Saisie mensuelle : copier-coller JOUR→LIEU depuis
leurs Excel, ou Romuald envoie les captures et Claude insère (novembre et décembre 2026 puis janvier 2027 saisis ainsi ; « GUIVLANC 32 » de Gilles = Guiclan ; plus de tournées à partir du 24 décembre ; « LAMPAUL + SAINT SAUVEUR » = Lampaul-Guimiliau ; « LPL » = Lampaul-Plouarzel). `lireLieu` reconnaît les
communes (numéros de tournée ignorés, « + » / « / », alias PORTSALL/BRIGNOGAN/MILIAC). Communes livrées par la même tournée : `COMMUNES_ASSOCIEES`
(23/11/2026 : Irvillac ⇒ + Tréflévénez, tournée de Julien), ajoutées par `lireLieu` et par `conseilsLivraison` (`avecAssociees`). Coordonnées des communes et du
dépôt (71 rue Vasco de Gama) dans `src/data/coordonneesCommunes.js` ; `conseilsLivraison` : ≤ 10 km du dépôt = zone de
Romuald, sinon jours de tournée dans la commune ou à ≤ 3 km (réglages `parametres_site.tournees_rayon_depot` /
`tournees_rayon_proximite`), simple conseil, aucun conseil si pas de tournée. Texte client validé (« Un camion Bontin
passe près de chez vous… simple suggestion… », sans nom de commune) : bloc `ConseilTournee.jsx` version B « Livraison
groupée » (vert forêt, dates en pages de calendrier, choisie en brique), affiché dans le panier (CartPage, mode livraison, zone OK) SEULEMENT si l'admin coche « Afficher le conseil »
(onglet Tournées, `parametres_site.tournees_conseil_actif`, `supabase-tournees-client.sql`) ; données via la fonction SQL
`tournees_a_venir()` (dates + communes, sans le commercial, vide si désactivé) ; dates conseillées ajoutées à la liste
des jours même au-delà des 7 jours, si le calendrier a des créneaux ce jour-là (« 🌿 jour conseillé »).
**Mode fêtes** (13/11/2026, `supabase-fetes.sql`) : admin → onglet « Fêtes » (`FetesPanel.jsx`) : case « Afficher le menu
des fêtes » (`parametres_site.fetes_actif`, décochée par défaut) qui remplace la bannière de l'accueil (`Hero.jsx`) par
`HeroFetes.jsx` (maquette validée : carte « Le menu des fêtes » à coins coupés + filet or, décompte « J - 42 » jusqu'à
`date_cible`, 4 photos produits carrées cadrées comme sur le site avec phrase dorée, puis « Les dates à retenir » ; dates
passées masquées automatiquement). Rubrique « Les fêtes » (page `/fetes`, lien rouille en tête du menu, bouton de la
bannière) : liste libre de produits dans l'ordre choisi (`fetes.produits` = [{id, couverture, phrase, nom}]), ceux cochés
« En couverture » (4 max, `produitsCouverture`) = photos de la bannière. Page et lien cachés aux clients tant que la case
est décochée (un admin voit `/fetes` avec un bandeau « aperçu »), pas dans le sitemap. Contenu dans
`parametres_site.fetes` (jsonb, SQL appliqué le 13/11/2026), valeurs de départ et calculs dans `src/lib/fetes.js`.
CONTENU DE LA RUBRIQUE = RAYON « Fêtes » DE L'ADMIN (16/11/2026, décision de Romuald) : Sylvie range les produits avec
« + autre rayon » → Fêtes › sous-catégorie (ou Fêtes en rayon principal) et gère les sous-catégories (et leur ordre) dans
l'onglet Catégories ; tout apparaît automatiquement dans `/fetes` (`rayonFetes`, `sousRayonsFetes`, `estRayonFetes`,
`libelleSousRayon` qui retire un tiret de tri « -Apéritif » dans `src/lib/fetes.js`). Le rayon « Fêtes » n'apparaît JAMAIS
comme rayon ordinaire dans le menu (`categoriesMenu` dans Header.jsx) ; `/rayon/fetes[/x]` affiche la rubrique ; exclu du
sitemap. Menu déroulant « Les fêtes » en tête (sous-catégories qui ont des produits), boutons de filtre, groupes par
sous-catégorie sur « Tout » (+ « Et aussi » pour les produits sans sous-catégorie). ORDRE DES PRODUITS par sous-catégorie (17/11/2026) : onglet Fêtes → cliquer une sous-catégorie → ▲ ▼ / « En 1er »,
enregistré dans `fetes.ordre` = { sous-catégorie: [ids] } (clé '' = « Et aussi »), appliqué par `trierFetes` (App.jsx, page et
groupes de « Tout ») ; produit absent de la liste = à la fin, alphabétique. `fetes.produits` ne sert plus qu'aux
4 photos de la bannière (onglet Fêtes → « Les 4 photos de la bannière d'accueil »). La RUBRIQUE (menu + page) a sa propre case
`fetes.rubrique` (défaut cochée, `rubriqueFetesVisible`), en haut de l'onglet Fêtes, INDÉPENDANTE de la bannière, des étoiles
et de leurs dates (Romuald, 16/11/2026 : visible dès maintenant pour ceux qui veulent déjà voir les produits de fêtes). Les anciennes listes propres
(`fetes.sous_rayons`, menu « + les fêtes » par ligne) ont été retirées le même jour.
Étoiles dorées sur tout le site pendant la période des fêtes (16/11/2026, `EtoilesFetes.jsx`, canvas fixe sans clics, ~22 étoiles
à 4 branches comme la bannière, descente lente + scintillement ; pas dans l'admin ni si « réduire les animations ») ; case
`fetes.etoiles` dans l'onglet Fêtes. La neige a été essayée puis refusée par Romuald. Rupture d'un produit du rayon Fêtes (11/12/2026) : « Victime de son succès » au lieu de « Bientôt de retour » (`texteRupture`/`estProduitFetes` dans fetes.js, réglable `fetes.rupture` dans l'onglet Fêtes ; carte + fiche produit). Rappel « Passer en Retrait » sorti dans `BandeauRetrait.jsx` (commun aux deux bannières).
**Mode Black Friday** (13/11/2026, `supabase-black-friday.sql`, maquette 2 « ticket de caisse » choisie) : admin → onglet
« Black Friday » (`BlackPanel.jsx`) : case `parametres_site.black_actif` (prioritaire sur le mode fêtes) → `HeroBlack.jsx`
remplace la bannière de l'accueil (titre plein + contour, ticket Bontin avec lignes prix barré / prix remisé, « Vous
économisez jusqu'à X % », code-barres, vignettes des 4 premiers produits) + lien noir en tête du menu (`black.menu`, vers
`black.lien`, défaut /promotions). Prix = VRAIES promos des fiches produits (`ligneTicket` dans `src/lib/blackFriday.js`,
même conditionnement et remise retrait que la carte produit) ; produit sans promo en cours / en rupture / masqué = absent
du ticket client (signalé en rouge dans l'aperçu admin). Contenu `parametres_site.black` (jsonb : textes + liste d'ids).
**Période d'affichage des bannières saisonnières** (15/11/2026, `src/lib/periode.js`) : Black Friday et Fêtes ont des
dates `debut`/`fin` (dans `black` / `fetes`, défauts 23→29/11/2026 et 30/11/2026→02/01/2027) ; visible = case cochée ET
date du jour (Paris) dans la période (`blackVisible` / `fetesVisible`, utilisés par App.jsx et Header.jsx) ; badge
« Programmé / Visible / Terminé » dans l'admin (`etatAffichage`). Opération Black Week 2026 : promos ≤ 25 % (règle de
Romuald) + colis à -30 % ; kit Facebook `docs/black-week/` ; programme complet `docs/programme-fin-annee-2026.txt`.
**Kit réseaux sociaux des fêtes** (20/11/2026) : `docs/fetes-decembre/` (guide `kit-fetes.html`, visuels, programme) fabriqué par
`node docs/fetes-decembre/source/generer.mjs` (calendrier et textes dans `source/publications.mjs`, photos lues chez Supabase,
rendu Chrome) ; copie nommée par jour dans Bureau › « Bontin Facebook et Instagram » › « Fetes Bontin 2026 » (dossiers rangés là par Romuald le 25/11). Règle : jamais 2 fois le même produit dans le mois.
**Kit janvier 2027 semaine 1** (09/12/2026) : `docs/janvier-2027/` (guide `kit-janvier.html`, 3 visuels, programme) fabriqué par
`node docs/janvier-2027/source/generer.mjs` (promos du flyer dans `source/publications.mjs`), copie dans Bureau › « Bontin Facebook et Instagram » ›
« Janvier Bontin 2027 ». Charte du site hors fêtes (pierre/forêt/brique, pas d'or ni d'étoiles). Prix du flyer ≠ site pour 5 promos sur 6 (voir le guide).
ATTENTION : l'admin (`/admin`) n'est PAS dans le `PriceModeProvider` du site → tout aperçu admin qui utilise
`usePriceMode` doit avoir son propre `<PriceModeProvider>` (bug du 14/11/2026 : onglet Black Friday qui plantait).
**Ordre des rayons et sous-catégories** (17/11/2026) : flèches ▲ ▼ dans l'onglet Catégories (`CategoriesPanel.jsx`,
`moveCategory`/`moveSubcategory` dans `useCategories`, colonnes `ordre` existantes, renumérotées 0, 1, 2…) ; le menu
du site suit cet ordre.
**Deuxième photo produit** (17/11/2026, `supabase-photo2.sql`, demandé pour les bûches) : colonnes
`produits.photo2_url`/`photo2_zoom`/`photo2_pos_x`/`photo2_pos_y` ; réglée dans la Fiche produit de l'admin (carré
« Deuxième photo », `ProductDetailsModal`, même éditeur de cadrage) ; visible SEULEMENT sur la fiche produit du site
(`ProductDetailPage` : flèche › / ‹ sur la photo, deux petits carrés en bas, glisser du doigt sur téléphone) ; jamais
sur les cartes. Remplacer/retirer la 2e photo ou supprimer le produit supprime aussi son fichier (`useProducts`).
**Consentement SMS** (16/11/2026, `supabase-consentement-sms.sql`) : case « J'accepte de recevoir les promotions de Bontin par
SMS » sous le téléphone (`ChampsCompte.jsx`, création ET « Mon compte »), jamais cochée d'office ; `clients.accepte_sms` +
`sms_consenti_le` (posée par le déclencheur `clients_consentement_sms`, preuve de l'accord, vidée au retrait) ; enregistré
par `creer-compte` ; admin Clients : colonne SMS + bouton « Copier les numéros (SMS acceptés) » ; politique de
confidentialité mise à jour (STOP). Tout SMS promo doit contenir « STOP » (mention de désinscription).
**Emails de création de compte** (26/11/2026) : `creer-compte` envoie « Bienvenue chez Bontin » au client (depuis
contact@bontin.fr, code parrain + bon de filleul s'il y en a, gabarit `emailBienvenue`) et « Nouveau compte client » à
`ADMIN_EMAIL` (commune, téléphone, connu par, parrain, offres email/SMS, rang du compte, gabarit `emailNouveauCompte`) ;
jamais pour les adresses @example.com (test) ; un échec d'envoi ne bloque pas la création.
**Paniers abandonnés** (26/11/2026) : suivi e-commerce Matomo (`panierModifie` / `commandeEnregistree` dans
`src/lib/statistiques.js`, appelés par `CartContext` et `CartPage`) ; anonyme ; nécessite la case « Site e-commerce »
dans Matomo (Administration → Sites web → Gérer). Rapport : Matomo → E-commerce → Paniers abandonnés.
**Annulation d'une commande** (14/12/2026, `supabase-annulation.sql`) : statut « Annulée » (`annulee`) dans le menu
des Commandes de l'admin → fenêtre de confirmation (`FenetreAnnulation` dans `OrdersPanel.jsx`) avec la case « Envoyer
l'email « Commande annulée » au client » JAMAIS cochée d'office, petit mot facultatif et aperçu exact de l'email
(gabarit `emailAnnulation`). Envoi par la fonction `avis-annulation` (depuis contact@bontin.fr, admins seulement, commande réellement `annulee`,
un seul envoi : `commandes.email_annulation_le`). Oubli de la case : bouton « Envoyer l'email d'annulation » dans le détail
de la commande. Un code promo ou un bon utilisé par une commande annulée reste compté comme utilisé. « Annulée » visible
dans Mon compte. Aperçu : `docs/apercu-emails/8-annulation.jpg`.
**Mot de passe oublié** (12/11/2026) : lien sous chaque connexion (`MotDePasseOublie.jsx`) → fonction `mot-de-passe-oublie`
(email depuis contact@bontin.fr, gabarit `emailMotDePasse`, réponse identique compte ou non, admins exclus, 3/h par adresse
via `demandes_mot_de_passe`, `supabase-mot-de-passe.sql`) → page `/nouveau-mot-de-passe?jeton=` (`verifyOtp` recovery au
moment de valider). Œil afficher/masquer sur tous les mots de passe (`ChampMotDePasse.jsx`).
**Comptes clients** (21/10/2026) : compte obligatoire pour commander, créé dans le formulaire du
panier (onglets « Je crée mon compte » / « J'ai déjà un compte ») ou dans « Mon compte »
(`#mon-compte` : historique des commandes, modification des informations, désinscription des
offres, suppression du compte). Création côté serveur par la fonction Supabase `creer-compte`
(compte actif tout de suite, sans email de confirmation) ; fiche dans la table `clients`
(prénom, nom, email, téléphone, date de naissance, adresse, offres, « connu par ») ; commandes
rattachées par `commandes.client_id`. Connexion partagée site/admin : `src/context/AuthContext.jsx`.
Champs du formulaire : `ChampsCompte.jsx`. Admin → onglet « Clients » (`ClientsPanel.jsx`).
Politique de confidentialité : `#confidentialite` (`legalContent.js`), à faire valider.
En attente : le
bon d'anniversaire de 10 € (valable 14 jours après l'anniversaire), qui demandent des emails.

**Reste à faire avant la bascule sur www.bontin.fr et la publicité** (audit du 19/10/2026) :
1. Photos / quota Supabase : FAIT le 19/10/2026 sans toucher à la qualité des photos produits —
   chargement différé (`loading="lazy"` dans `CroppableImage`, sauf bannière et photo de la fiche),
   logos fournisseurs réduits à 400 px max (6,45 → 2,28 Mo ; les originaux restent dans le bucket
   sous leur ancien nom, sans le suffixe `-allege` : ne pas les supprimer comme « orphelins » sans
   accord), compression automatique des futurs logos (`useSuppliers`). Supabase impose
   `no-cache` côté navigateur (revalidation sans retéléchargement). Supabase Pro reste conseillé avant la pub.
   Vitesse d'ouverture (21/10/2026) : requêtes partagées entre composants (`src/lib/requeteMemo.js`,
   5 s), produits + conditionnements en parallèle, catalogue du site chargé sans ingrédients ni
   description (`useProducts({ leger: true })`, l'admin charge tout), photos de la 1re rangée
   chargées tout de suite (`ProductCard prioritaire`). 13 → 7 requêtes, 1res photos à 0,3 s au lieu de 3,5 s.
   Lenteurs Supabase (22/10/2026 : 1 demande sur 5 bloquée 2 à 30 s chez eux, base saine) : les lectures
   sans réponse au bout de 3,5 s puis 7 s sont relancées (`src/lib/fetchAvecRelance.js`, branché dans
   `supabaseClient.js`) ; jamais les envois (commandes, photos), pour ne rien enregistrer deux fois.
   Calendrier : FAIT le 19/10/2026 (admin → onglet « Calendrier », `CalendarPanel.jsx` : jours
   fermés au retrait, à la livraison ou aux deux + bouton « Fermer les jours fériés » ; créneaux
   indisponibles par jour de la semaine ; horaires spéciaux d'une date précise (matin, après-midi,
   de telle heure à telle heure, séparément livraison/retrait, prioritaires sur la semaine) ;
   colonnes `jours_fermes`/`creneaux_indisponibles`/`horaires_speciaux` ;
   logique dans `src/lib/pickupSlots.js`, utilisée par `CartPage`). Vide au départ : à régler par Romuald.
2. Abonnements : Supabase Pro avant la pub. Hébergement : DÉCIDÉ le 23/10/2026 = espace web IONOS déjà payé
   (pas Vercel Pro). PRÊT le 27/10/2026 : `public/.htaccess` (testé avec Apache) + robot
   `.github/workflows/envoi-ionos.yml` (éteint tant que la variable GitHub `IONOS_ENVOI` ≠ `oui`) ; mode
   d'emploi pas à pas dans `docs/IONOS.md` (SFTP, secrets, test sur `nouveau.bontin.fr`, bascule sans
   toucher aux lignes DNS ni aux mails). Adresse officielle : https://bontin.fr (www redirigé), comme l'ancien site.
   Photos servies par IONOS sur bontin.fr (`public/photo-cache.php` + `src/lib/photos.js`, roue de secours vers
   Supabase) → l'offre gratuite Supabase suffit (~100 000 visites/mois) ; sauvegarde chiffrée de la base chaque
   nuit sur IONOS (`.github/workflows/sauvegarde.yml`, éteinte tant que la variable `SAUVEGARDE` ≠ `oui`).
   Décision du 27/10/2026 : rester en Supabase gratuit tant que le trafic le permet.
3. Emails : FAIT le 27/10/2026 — bontin.fr vérifié dans Resend (3 lignes DNS IONOS : resend._domainkey,
   send MX, send TXT ; région Irlande), secret `FROM_EMAIL=commandes@bontin.fr` ; réponses des clients vers
   `REPLY_TO` (défaut contact@bontin.fr) ; avis de commande vers `ADMIN_EMAIL` (défaut logistique@elorngel.fr).
4. IONOS (domaine, DNS et mails y sont) : une seule boîte, contact@bontin.fr (email affiché par le site depuis
   le 23/10/2026), à faire suivre vers logistique@elorngel.fr ; logistique@bontin.fr n'existe pas ; bascule DNS
   (A vers Vercel, supprimer l'AAAA, www en CNAME, ne pas toucher MX/SPF/DMARC) ; garder
   l'ancien PrestaShop un mois + export clients.
5. CGV = copie de l'ancien site (19/10/2026), paiement et contact RGPD corrigés à la demande de
   Romuald. Médiateur : décision du 27/10/2026 = pas de médiateur pour l'instant (Romuald informé
   de l'obligation ; à ajouter dans l'article 9 des CGV seulement s'il le demande). Pas de politique de confidentialité (l'ancien site
   n'en avait pas).
6. Données : commandes test du 10/09 supprimées le 23/10/2026 ; reste 16 produits sans ingrédients (INCO).
7. Plus tard : redirections des anciennes adresses PrestaShop + robots/sitemap,
   tarifs de livraison selon la distance, mesure d'audience, fiche Google.

**En sommeil (code et données conservés, juste désactivé le 02/10/2026)** :
- Questionnaire de conseil produit ("Besoin d'un conseil ?" → occasions type
  "Apéro" → suggestions ciblées, avec recours à l'IA en dernier ressort). Build
  complet et fonctionnel (admin "Occasions", assistant client, fonction
  Supabase `conseil-produit`, journal des interactions) mais pas d'utilité
  perçue pour l'instant. Désactivé en retirant simplement le bouton d'accès
  dans `Header.jsx` (desktop + mobile) — tout le reste (table `occasions` et
  son contenu, la fonction Edge, `ConseilProvider`/`ConseilAssistant` montés
  dans `App.jsx`) est intact. Le 28/10/2026, la fonction Edge `conseil-produit` a été
  DÉBRANCHÉE de Supabase (supprimée en ligne, code conservé dans `supabase/functions/conseil-produit/`) pour
  qu'elle ne puisse plus être appelée (coût IA). À la réactivation : `supabase functions deploy conseil-produit
  --use-api`, et aligner le calcul de promo de la fonction (`conseil.ts`) sur `pricing.js` (prix promo + dates). Pour réactiver : remettre le bouton "Besoin d'un
  conseil ?" dans `Header.jsx` (voir l'historique git pour le code exact
  retiré).

## Points de vigilance connus
- **Quota Supabase (incident du 01/10/2026)** : le projet (offre Free) a
  dépassé son quota gratuit "Cached Egress" à cause des photos produits
  stockées en pleine résolution (522 Mo, jusqu'à 8 Mo/photo, souvent en PNG
  pour des photos). Nettoyé une fois (bucket ramené à ~41 Mo) et corrigé pour
  l'avenir : tout envoi de photo (produit, bannière, logo fournisseur) passe
  désormais par `src/lib/imageResize.js` (redimensionnement + compression
  côté navigateur avant envoi), et remplacer/supprimer une photo supprime
  maintenant l'ancien fichier du stockage (`updateProduct`/`updateSettings`
  dans les hooks, + policy SQL `supabase-suppression-photos.sql` nécessaire
  pour que la suppression soit autorisée). Pendant le nettoyage, les logos
  fournisseurs (table `fournisseurs`, même bucket `photos-produits`) ont été
  supprimés par erreur puis restaurés — si un futur nettoyage du stockage est
  refait, bien vérifier les **trois** sources avant de considérer un fichier
  orphelin : `produits.photo_url` (et `produits.photo2_url`), `parametres_site.hero_url`/`logo_url`, et
  `fournisseurs.logo_url`.
- **Bascule vers bontin.fr** : la fonction `send-order-emails` lit `FROM_EMAIL`
  et `ADMIN_EMAIL` dans les secrets Supabase (défaut : expéditeur de test Resend
  + `logistique@elorngel.fr`). Une fois `bontin.fr` vérifié dans Resend :
  `supabase secrets set FROM_EMAIL=commandes@bontin.fr`. ADMIN_EMAIL (avis « Nouvelle commande », plusieurs adresses
  séparées par des virgules) = logistique@elorngel.fr,sylvie@elorngel.fr,contact@bontin.fr depuis le 06/11/2026 ;
  Romuald lit contact@bontin.fr dans Mail (Mac + iPhone, IMAP imap.ionos.fr / SMTP smtp.ionos.fr), Sylvie non. ATTENTION : le domaine bontin.fr est dans le contrat « Hébergement Web Plus » IONOS du
  PrestaShop — ne pas résilier l'hébergement sans en sortir d'abord le domaine et les mails.
- **Resend** : bontin.fr vérifié le 27/10/2026, les confirmations clients partent (testé, livrées par Resend).
  « Mot de passe oublié » et bon d'anniversaire sont désormais possibles techniquement (pas encore codés).
- **Sécurité admin et base (21/10/2026)** : l'admin passe par de vrais comptes Supabase
  (`AdminGate.jsx` : nom d'utilisateur « sylvie » → identifiant interne
  `sylvie@admin.bontin.fr`, voir `emailAdmin`), reconnus par la table `admins` et la
  fonction SQL `is_admin()` (comptes : sylvie, romuald, ianis — le patron, créé le 23/10/2026). Base VERROUILLÉE le 21/10/2026
  (`supabase-securisation.sql` : catalogue modifiable par les seuls admins, chaque client ne
  voit que ses commandes et sa fiche, photos envoyées par les seuls admins) — vérifié en ligne
  (visiteur, client, admin). Créer un admin : compte via l'API admin de Supabase (clé
  service_role récupérée par `supabase projects api-keys`, jamais écrite) + ligne dans `admins`. Accès admin par
  `/#admin` ; le lien « Administration » n'apparaît que pour un admin connecté.
