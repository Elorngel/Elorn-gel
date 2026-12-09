// Kit Facebook / Instagram de janvier 2027 — semaine 1 (lundi 4 → dimanche 10 janvier).
// Promos du mois = flyer « Les promos de janvier » (du 1er au 31/01/2027) fourni par Romuald le 09/12/2026.
// La publication du 1er janvier est déjà prête (faite par Romuald). Ici : 3 publications de la semaine 1.
// Règles reprises du kit des fêtes : PAS de lien ni de « bontin.fr » dans les textes Facebook (aperçu à retirer),
// le nom du site est discret sur les images ; Instagram : « lien dans la bio ».

export const LIEN_IG = '👉 Lien dans la bio'
const TAGS_BASE = '#Bontin #Plouédern #Landerneau #Finistère #Bretagne #commercelocal #surgelés'

// Les 5 promos du flyer (les bâtonnets glacés du flyer ne sont finalement PAS en promo : plusieurs parfums à des prix
// différents, décision de Romuald du 09/12/2026) (prix du flyer). id = 8 premiers caractères de l'id Supabase (photo lue sur le site).
export const PROMOS = {
  steaks: { ids: ['599f5519'], nom: '12 steaks hachés façon bouchère', detail: '15 % MG · 12 × 125 g', prix: '28,49 €', avant: '29,99 €', eco: '1,50 €' },
  lot: { ids: ['30680044', 'ce891ba6'], nom: 'Lot 4 paniers poulet poireaux + 4 feuilletés Saint-Jacques', affiche: 'Lot 4 paniers poulet poireaux + 4 feuilletés St&nbsp;Jacques', detail: 'Le lot · 8 × 110 g', prix: '15,99 €', avant: '17,48 €', eco: '1,49 €' },
  merlu: { ids: ['c4b1d987'], nom: 'Cœur de filet de merlu blanc', affiche: 'Cœur de filet de merlu', detail: '1 kg · sans arêtes', prix: '14,69 €', avant: '15,69 €', eco: '1,00 €' },
  jambon: { ids: ['2a6954be'], nom: 'Jambon grill', detail: '6 tranches de 150 g', prix: '8,89 €', avant: '13,39 €', eco: '4,50 €' },
  aiguillettes: { ids: ['5d94d212'], nom: 'Aiguillettes de poulet', detail: '1,5 kg · 28 à 30 pièces', prix: '19,49 €', avant: '20,99 €', eco: '1,50 €' },
}

export const PUBLICATIONS = [
  {
    cle: '01-reprise-promos', date: '2027-01-04', heure: '12 h', titre: 'Réouverture + les promos de janvier', type: 'mosaique',
    tags: '#promos #janvier #bonplan',
    texte: `👋 On est de retour !

Le dépôt de Plouédern rouvre ce lundi 4 janvier : livraisons et drive reprennent dès aujourd'hui.

Et pour bien commencer l'année, voici nos promos de janvier, valables tout le mois :
🥩 12 steaks hachés façon bouchère 15 % MG : 28,49 € au lieu de 29,99 €
🥐 Lot 4 paniers poulet poireaux + 4 feuilletés Saint-Jacques : 15,99 € au lieu de 17,48 €
🐟 Cœur de filet de merlu, 1 kg : 14,69 € au lieu de 15,69 €
🍖 Jambon grill, 6 tranches : 8,89 € au lieu de 13,39 €
🍗 Aiguillettes de poulet, 1,5 kg : 19,49 € au lieu de 20,99 €

Du 1er au 31 janvier, dans la limite des stocks. À commander sur notre site, en livraison ou en drive au dépôt de Plouédern.

{LIEN}`,
  },
  {
    cle: '02-steaks-haches', date: '2027-01-06', heure: '18 h 30', titre: 'Steaks hachés façon bouchère', type: 'vedette', promo: 'steaks',
    sur: 'Notre meilleure vente', tags: '#steakhaché #burger #promo',
    texte: `🍔 Notre meilleure vente passe en promo tout le mois de janvier !

12 steaks hachés façon bouchère, viande bovine française à 15 % de matières grasses : 28,49 € au lieu de 29,99 € (12 × 125 g, soit 1,5 kg).

Burger maison, steak-frites ou steak-purée : 1 à 2 minutes à feu vif de chaque côté, puis 4 minutes à feu doux, sans décongélation. Simple et efficace !

Jusqu'au 31 janvier, dans la limite des stocks.

{LIEN}`,
  },
  {
    cle: '03-merlu', date: '2027-01-08', heure: '12 h', titre: 'Vendredi, c’est poisson : le merlu', type: 'poisson', promo: 'merlu',
    tags: '#poisson #merlu #vendredipoisson #promo',
    texte: `🐟 Vendredi, c'est poisson !

Après les repas de fêtes, on se fait du bien avec notre cœur de filet de merlu blanc : une chair blanche et tendre, sans arêtes. À la poêle (4 à 5 minutes par face) ou au four (15 à 20 minutes à 180 °C), avec un filet de citron et quelques légumes.

1 kg · 14,69 € au lieu de 15,69 €, tout le mois de janvier.

{LIEN}`,
  },
]

export const texteFacebook = (p) => p.texte.replace('{LIEN}', '').trim()
export const texteInstagram = (p) => `${p.texte.replace('{LIEN}', LIEN_IG).trim()}\n\n${p.tags} ${TAGS_BASE}`
