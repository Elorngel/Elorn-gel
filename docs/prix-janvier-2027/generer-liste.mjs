// Liste des nouveaux prix au 01/01/2027, à coller dans Admin → Prix à venir (« coller une liste »).
// Depuis le dossier du projet :  node docs/prix-janvier-2027/generer-liste.mjs
// Lit les prix ACTUELS du site (Supabase) et les compare au catalogue papier (catalogue.mjs).
// Règle : le conditionnement qui correspond au catalogue prend le prix du catalogue ; la fiche et les autres
// conditionnements (dont ceux du drive) suivent la même hausse, au centime près.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { CATALOGUE } from './catalogue.mjs'

const ici = path.dirname(fileURLToPath(import.meta.url))
const racine = path.resolve(ici, '../..')

// Correspondances vérifiées à la main (désignation du catalogue → 8 premiers caractères de l'id du produit du site).
// ABSENT = pas sur le site ; VERIFIER = conditionnement différent du catalogue, à régler à la main.
const ABSENT = 'absent', VERIFIER = 'verifier'
const FORCE = {
  '6 galettes saumon poireaux': ABSENT,
  '12 coquilles Saint-Jacques à la bretonne': ABSENT,
  'Hachis parmentier de canard|800g': ABSENT,
  'Entrecôte de bœuf': ABSENT,
  '4 steaks hachés de poulet': ABSENT,
  '2 tartelettes au chocolat': ABSENT,
  'Mélange de 16 bâtonnets': ABSENT,
  "Jus d'orange des Amériques": ABSENT,
  'Faux filet': VERIFIER, // site : BIFTECK FAUX-FILET 1 kg à 27,99 € ; catalogue : 600 g à 22,49 € (37,48 €/kg)
  'Escalope de veau': VERIFIER, // site : ESCALOPES DE VEAU 1 kg à 31,99 € ; catalogue : 600 g à 21,40 € (35,67 €/kg)
  'Pinces de tourteaux cuites': VERIFIER, // site : 1 kg à 27,69 € ; catalogue : 750 g à 27,45 € (36,60 €/kg)
  '10 steaks hachés façon bouchère 15% MG': '38d78bbb',
  '12 steaks hachés façon bouchère 15% MG': '599f5519',
  '4 feuilletés chèvre-épinards': '7501eb99', // « 4 PANIERS CHEVRE EPINARD » sur le site
  "Parmentier d'effiloché de bœuf": '510f736d',
  'Pavé de saumon avec peau': 'c61272c1',
  'Grosses crevettes sauvages': '69e87724',
  'Petites noix de Saint-Jacques': 'd3a93761',
  'Tournedos filet': 'ea872e54',
  "Côtes d'agneau": '2aa6ac50',
  'Saucisses fumées': '998ca529',
  'Jambon grill (10 tranches)': '2a6954be',
  'Aiguillettes de poulet panées': 'e616a0e1',
  '8 cordons bleus': 'c016ef0b',
  'Brochettes mexicaines ou thym citron': ['06981967', '535c644f'],
  'Petits pois': '91d8c7f3',
  '48 crêpes froment': 'abcfe082', // le site vend par 12 : prix ramené à 12 crêpes
  'Grillé aux abricots': 'af619fa1',
  '8 éclairs chocolat ou café': ['f4d77846', 'd22d8de1'],
  '8 cornets artisanaux framboise': 'fbe61ef5',
  '8 cornets artisanaux citron': '3c4701b5',
  '8 cornets artisanaux mangue passion': '83df7c9a',
  '14 coupes vanille caramel': '2f49f633', // le site : 14 coupes en fiche, 8 coupes en conditionnement
  '14 coupes dame blanche': 'ebab242f',
  '14 coupes brésiliennes': '7e671b5b', // 17,25 € les 14 = 9,86 € les 8 du site : pas une hausse
  '24 Mars glacés': '1fbd0c41', // le site vend par 12 : prix ramené à 12
  '24 Twix glacés': '8dcf5cfd',
  '24 Snickers glacés': '49be34aa',
  '24 Snickers Gold glacés': '51af7b80',
  'Bac caramel au beurre salé': 'c9adba10',
  'UBY rosé Côte de Gascogne (BIB)': '21872b37',
  'Cuisses de poulet blanc': '98cc6ba2',
  'Hachis parmentier de canard|310g': 'e9ef98ee',
  'Filet de truite sans arêtes': '438a8c7b',
}
// Packs du site différents du catalogue : prix du catalogue ramené au pack du site (division).
const DIVISEUR = { '14 coupes brésiliennes': 1.75, '48 crêpes froment': 4, '24 Mars glacés': 2, '24 Twix glacés': 2, '24 Snickers glacés': 2, '24 Snickers Gold glacés': 2 }
// Écarts de plus de 20 % déjà confirmés par le flyer des promos de janvier (pas à revérifier).
const CONFIRMES = new Set(['c4b1d987', '2a6954be'])

const env = Object.fromEntries(fs.readFileSync(path.join(racine, '.env.local'), 'utf8').split('\n').filter((l) => l.includes('='))
  .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]))
const h = { apikey: env.VITE_SUPABASE_ANON_KEY, Authorization: 'Bearer ' + env.VITE_SUPABASE_ANON_KEY }
const ps = await (await fetch(env.VITE_SUPABASE_URL + '/rest/v1/produits?select=id,nom,poids,prix_livraison,dispo_livraison,actif', { headers: h })).json()
const vs = await (await fetch(env.VITE_SUPABASE_URL + '/rest/v1/variantes_produit?select=*', { headers: h })).json()
for (const p of ps) p.variantes = vs.filter((v) => v.produit_id === p.id).sort((a, b) => (a.ordre ?? 0) - (b.ordre ?? 0))

const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim()
const STOP = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'a', 'au', 'aux', 'et', 'en', 'l', 'd', 'ou', 'pur', 'x', 'g', 'kg', 'ml', 'bouteille', 'bib', 'sans', 'avec'])
const toks = (s) => norm(s).split(' ').filter((t) => t && !STOP.has(t)).map((t) => t.replace(/s$/, ''))
const score = (a, b) => {
  const A = new Set(toks(a)), B = new Set(toks(b))
  let i = 0
  for (const t of A) if (B.has(t)) i++
  return (i / Math.max(1, Math.min(A.size, B.size))) * (i / Math.max(A.size, B.size)) ** 0.3
}
const arrondi = (n) => Math.round((n + Number.EPSILON) * 100) / 100
const eur = (n) => `${Number(n).toFixed(2).replace('.', ',')} €`

const net = (t) => String(t).replace(/\s+/g, ' ').trim()
const lignes = [] // lignes à coller
const aVerifier = [] // écarts > 20 %
const absents = [], packs = [], inchanges = []

for (const [page, nom, cond, prixCatalogue] of CATALOGUE) {
  const force = FORCE[`${nom}|${cond}`] ?? FORCE[nom]
  if (force === ABSENT) { absents.push(`p.${page} ${nom} ${cond} — ${eur(prixCatalogue)}`); continue }
  if (force === VERIFIER) { packs.push(`p.${page} ${nom} ${cond} — ${eur(prixCatalogue)}`); continue }
  const ids = force ? [].concat(force) : [ps.map((p) => ({ p, s: score(nom, p.nom) })).sort((a, b) => b.s - a.s)[0].p.id.slice(0, 8)]
  for (const id8 of ids) {
    const p = ps.find((x) => x.id.startsWith(id8))
    const cible = arrondi(prixCatalogue / (DIVISEUR[nom] || 1))
    // Toutes les lignes de prix du produit : la fiche, puis chaque conditionnement.
    const prix = [{ ref: `#${p.id.slice(0, 8)}`, lib: `fiche (${p.poids || '—'})`, ancien: Number(p.prix_livraison), livraison: p.dispo_livraison !== false },
      ...p.variantes.map((v) => ({ ref: `#${p.id.slice(0, 8)}/${v.id.slice(0, 8)}`, lib: `${v.poids}${v.dispo_livraison === false ? ' (drive)' : ''}`, ancien: Number(v.prix_livraison), livraison: v.dispo_livraison !== false }))]
      .filter((x) => x.ancien > 0)
    // La ligne du catalogue = celle vendue en livraison dont le prix actuel est le plus proche.
    const candidates = prix.filter((x) => x.livraison)
    const ref = (candidates.length ? candidates : prix).reduce((a, b) => (Math.abs(b.ancien - cible) < Math.abs(a.ancien - cible) ? b : a))
    const ratio = cible / ref.ancien
    const changements = []
    for (const x of prix) {
      let nouveau
      if (Math.abs(x.ancien - ref.ancien) < 0.006) nouveau = cible // même prix que la ligne du catalogue
      else if (Math.abs(ratio - 1) < 0.005) continue // simple écart d'arrondi : on ne touche pas aux autres lignes
      else nouveau = arrondi(x.ancien * ratio)
      if (Math.abs(nouveau - x.ancien) >= 0.005) changements.push({ ...x, nouveau })
    }
    if (!changements.length) { inchanges.push(p.nom.trim()); continue }
    const ecart = (ratio - 1) * 100
    const bloc = changements.map((c) => `${c.ref} ; ${c.nouveau.toFixed(2).replace('.', ',')} ; ${net(p.nom)} · ${c.lib} · avant ${eur(c.ancien)}`)
    if (Math.abs(ecart) >= 20 && !CONFIRMES.has(id8)) aVerifier.push({ titre: `p.${page} ${nom} : ${eur(ref.ancien)} → ${eur(cible)} (${ecart > 0 ? '+' : ''}${ecart.toFixed(0)} %)`, bloc })
    else lignes.push(...bloc)
  }
}

// Retouches : lignes que la règle automatique ne peut pas deviner (même prix que le flyer des promos de janvier).
lignes.push('#599f5519/0f9f36ac ; 29,99 ; STEAKS HACHES BOUCHERE 15%mg · 12x125 g · avant 29,98 €')

const sortie = path.join(ici, 'liste-a-coller.txt')
fs.writeFileSync(sortie, lignes.join('\n') + '\n')
fs.writeFileSync(path.join(ici, 'a-verifier.txt'), `NOUVEAUX PRIX DU 01/01/2027 — CE QUI N'EST PAS DANS LA LISTE À COLLER

1. ÉCARTS DE PLUS DE 20 % (à confirmer : si c'est bon, collez aussi ces lignes)
${aVerifier.map((a) => `\n• ${a.titre}\n${a.bloc.join('\n')}`).join('\n')}

2. CONDITIONNEMENT DIFFÉRENT ENTRE LE SITE ET LE CATALOGUE (à régler à la main dans « Prix à venir »)
${packs.map((x) => `• ${x}`).join('\n')}

3. DANS LE CATALOGUE MAIS PAS SUR LE SITE
${absents.map((x) => `• ${x}`).join('\n')}

4. PRIX DÉJÀ À JOUR (rien à faire) : ${inchanges.length} produits
`)
// Copie sur le Bureau
const bureau = path.join(os.homedir(), 'Desktop', 'Bontin Facebook et Instagram', 'Janvier Bontin 2027')
if (fs.existsSync(bureau)) {
  fs.copyFileSync(sortie, path.join(bureau, 'PRIX 01-01 - liste a coller.txt'))
  fs.copyFileSync(path.join(ici, 'a-verifier.txt'), path.join(bureau, 'PRIX 01-01 - a verifier.txt'))
}
console.log(`${lignes.length} lignes à coller · ${aVerifier.length} écarts > 20 % · ${packs.length} conditionnements différents · ${absents.length} absents · ${inchanges.length} inchangés`)
