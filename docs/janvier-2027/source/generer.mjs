// Kit de janvier 2027 (semaine 1) : visuels JPG, guide HTML, programme texte et dossier sur le Bureau.
// Depuis le dossier du projet :  node docs/janvier-2027/source/generer.mjs
// Charte du site (hors période des fêtes) : pierre, vert forêt, brique, coins carrés, Bebas Neue / Roboto Condensed /
// Public Sans. Besoin : Google Chrome et internet (photos lues chez Supabase, polices Google).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { PROMOS, PUBLICATIONS, texteFacebook, texteInstagram } from './publications.mjs'

const ici = path.dirname(fileURLToPath(import.meta.url))
const racine = path.resolve(ici, '../../..')
const kit = path.resolve(ici, '..')
const dossierVisuels = path.join(kit, 'visuels')
const travail = fs.mkdtempSync(path.join(os.tmpdir(), 'bontin-janvier-'))
const bureau = path.join(os.homedir(), 'Desktop', 'Bontin Facebook et Instagram', 'Janvier Bontin 2027')
const CHROME = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
  .filter(Boolean).find((p) => fs.existsSync(p))

// 1. Photos des produits
const env = Object.fromEntries(fs.readFileSync(path.join(racine, '.env.local'), 'utf8').split('\n').filter((l) => l.includes('='))
  .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]))
const entetes = { apikey: env.VITE_SUPABASE_ANON_KEY, Authorization: 'Bearer ' + env.VITE_SUPABASE_ANON_KEY }
const produits = await (await fetch(env.VITE_SUPABASE_URL + '/rest/v1/produits?select=id,nom,photo_url', { headers: entetes })).json()
const photo = {}
const taille = {}
for (const p of Object.values(PROMOS)) for (const id of p.ids) {
  const ligne = produits.find((x) => x.id.startsWith(id))
  const fichier = path.join(travail, id + '.jpg')
  fs.writeFileSync(fichier, Buffer.from(await (await fetch(ligne.photo_url)).arrayBuffer()))
  photo[id] = pathToFileURL(fichier).href
  const dims = execFileSync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', fichier]).toString()
  taille[id] = [Number(dims.match(/pixelWidth: (\d+)/)[1]), Number(dims.match(/pixelHeight: (\d+)/)[1])]
}

// Cadrage : le produit (zone en fractions de la photo, relevée à l'œil le 09/12/2026) est centré dans le cadre,
// le plus grand possible, sans jamais montrer les bandes noires de certaines photos du site (bandes = part en haut/bas).
const CADRAGE = {
  '599f5519': { x: [0.12, 0.95], y: [0.28, 0.85] },
  '30680044': { x: [0.02, 0.97], y: [0.08, 0.78], bandes: 0.075 },
  'ce891ba6': { x: [0.2, 0.82], y: [0.14, 0.78], bandes: 0.075 },
  'c4b1d987': { x: [0.03, 0.98], y: [0.26, 0.7], bandes: 0.075 },
  '2a6954be': { x: [0.05, 0.92], y: [0.25, 0.75], bandes: 0.075 },
  '5d94d212': { x: [0.08, 0.9], y: [0.34, 0.72], bandes: 0.075 },
  'b104414a': { x: [0.34, 0.8], y: [0.08, 0.95] },
}
function cadre(id, W, H, marge = 0.9) {
  const [iw, ih] = taille[id]
  const c = CADRAGE[id] || { x: [0, 1], y: [0, 1] }
  const b = c.bandes || 0
  const kCouvre = Math.max(W / iw, H / ((1 - 2 * b) * ih))
  const kProduit = Math.min((W * marge) / ((c.x[1] - c.x[0]) * iw), (H * marge) / ((c.y[1] - c.y[0]) * ih))
  const k = Math.max(kCouvre, kProduit)
  const cx = ((c.x[0] + c.x[1]) / 2) * iw * k, cy = ((c.y[0] + c.y[1]) / 2) * ih * k
  const borne = (v, min, max) => Math.min(max, Math.max(min, v))
  const ox = borne(W / 2 - cx, W - iw * k, 0)
  const oy = borne(H / 2 - cy, H - (1 - b) * ih * k, -b * ih * k)
  return `background-image:url('${photo[id]}');background-size:${(iw * k).toFixed(1)}px ${(ih * k).toFixed(1)}px;background-position:${ox.toFixed(1)}px ${oy.toFixed(1)}px;background-repeat:no-repeat`
}
const logo = pathToFileURL(path.join(racine, 'public/logo.png')).href

// 2. Les pages des visuels (1080 × 1350)
const CSS = `
:root{--ink:#1b231a;--forest:#23422b;--stone:#e7e2d3;--paper:#fbfaf6;--rust:#a34428;--gris:#4c5248}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1350px;overflow:hidden;position:relative;background:var(--stone);color:var(--ink);font-family:'Public Sans',sans-serif}
.logo{position:absolute;height:62px}
.blanc{filter:brightness(0) invert(1)}
.sur{font:700 24px 'Roboto Condensed';letter-spacing:8px;text-transform:uppercase;color:var(--rust)}
.titre{font:400 110px/.9 'Bebas Neue';color:var(--forest);letter-spacing:1px}
.photo{position:absolute;background-size:cover;background-position:50% 50%}
.prix{display:inline-block;background:var(--rust);color:var(--paper);font:400 84px/1 'Bebas Neue';padding:12px 22px 4px}
.avant{font:400 44px/1 'Bebas Neue';color:var(--gris);text-decoration:line-through;text-decoration-color:var(--rust);text-decoration-thickness:3px}
.eco{font:700 22px 'Roboto Condensed';letter-spacing:2px;text-transform:uppercase;color:var(--rust)}
.bande{position:absolute;left:0;right:0;bottom:0;height:86px;background:var(--forest);color:var(--paper);display:flex;align-items:center;justify-content:center;
  font:700 22px 'Roboto Condensed';letter-spacing:4px;text-transform:uppercase}
.bande b{color:#e7b49f;font-weight:700}
`
const page = (corps) => `<!doctype html><html lang="fr"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Public+Sans:wght@400;600;700&family=Roboto+Condensed:wght@700&display=block" rel="stylesheet">
<style>${CSS}</style></head><body>${corps}</body></html>`
const bande = '<div class="bande">Du 1er au 31 janvier · dans la limite des stocks · <b>&nbsp;bontin.fr</b></div>'

function mosaique() {
  // Grille : les steaks (meilleure vente) en grand sur 2 colonnes, puis les 4 autres promos.
  const PLACES = { steaks: [50, 330], lot: [722, 330], merlu: [50, 782], jambon: [386, 782], aiguillettes: [722, 782] }
  const grand = (p, x, y) => `<div style="position:absolute;left:${x}px;top:${y}px;width:652px;height:432px;background:var(--paper);border:1px solid rgba(27,35,26,.15)">
      <div class="photo" style="left:0;top:0;width:318px;height:430px;${cadre(p.ids[0], 318, 430, 0.95)}"></div>
      <span style="position:absolute;left:0;top:0;background:var(--forest);color:var(--paper);font:700 16px 'Roboto Condensed';letter-spacing:3px;padding:7px 12px">PROMO</span>
      <div style="position:absolute;left:342px;right:18px;top:30px">
        <div style="font:700 17px 'Roboto Condensed';letter-spacing:3px;text-transform:uppercase;color:var(--rust);white-space:nowrap">Notre meilleure vente</div>
        <div style="font:400 46px/.92 'Bebas Neue';color:var(--ink);margin-top:10px">${p.nom}</div>
        <div style="font:400 18px 'Public Sans';color:var(--gris);margin-top:8px">${p.detail} · 1,5 kg</div>
      </div>
      <div style="position:absolute;left:342px;right:18px;bottom:20px">
        <div class="eco" style="font-size:18px;margin-bottom:8px">Économisez ${p.eco}</div>
        <div style="display:flex;align-items:flex-end;gap:14px;white-space:nowrap"><span class="prix" style="font-size:72px;padding:9px 16px 3px">${p.prix}</span><span class="avant" style="font-size:32px">${p.avant}</span></div>
      </div>
    </div>`
  const tuiles = Object.entries(PROMOS).map(([cle, p]) => {
    const [x, y] = PLACES[cle]
    if (cle === 'steaks') return grand(p, x, y)
    const img = p.ids.length > 1
      ? p.ids.map((id, k) => `<div class="photo" style="left:${k * 159}px;top:0;width:157px;height:226px;${cadre(id, 157, 226, 0.96)}"></div>`).join('')
      : `<div class="photo" style="left:0;top:0;width:316px;height:226px;${cadre(p.ids[0], 316, 226)}"></div>`
    return `<div style="position:absolute;left:${x}px;top:${y}px;width:316px;height:432px;background:var(--paper);border:1px solid rgba(27,35,26,.15)">
      ${img}
      <span style="position:absolute;left:0;top:0;background:var(--forest);color:var(--paper);font:700 16px 'Roboto Condensed';letter-spacing:3px;padding:7px 12px">PROMO</span>
      <div style="position:absolute;left:18px;right:14px;top:240px">
        <div style="font:400 30px/.95 'Bebas Neue';color:var(--ink)">${p.affiche || p.court || p.nom}</div>
        <div style="font:400 17px 'Public Sans';color:var(--gris);margin-top:5px;white-space:nowrap;overflow:hidden">${p.detail}</div>
      </div>
      <div style="position:absolute;left:18px;bottom:16px;display:flex;align-items:flex-end;gap:12px">
        <span class="prix" style="font-size:48px;padding:7px 12px 2px">${p.prix}</span><span class="avant" style="font-size:28px">${p.avant}</span>
      </div>
    </div>`
  }).join('')
  return page(`
<div style="position:absolute;left:0;right:0;top:0;height:290px;background:var(--forest)"></div>
<img class="logo blanc" src="${logo}" style="left:50px;top:46px">
<div class="sur" style="position:absolute;right:50px;top:66px;color:#e7b49f">On est de retour !</div>
<div style="position:absolute;left:46px;top:114px;font:400 128px/.9 'Bebas Neue';color:var(--paper);letter-spacing:1px">Les promos de janvier</div>
<div style="position:absolute;left:50px;top:242px;font:700 23px 'Roboto Condensed';letter-spacing:4px;text-transform:uppercase;color:#e7b49f">Du 1er au 31 janvier · dans la limite des stocks</div>
${tuiles}<div class="bande">Livraison ou drive à Plouédern · <b>&nbsp;bontin.fr</b></div>`)
}

function vedette(pub) {
  const p = PROMOS[pub.promo]
  return page(`
<div class="photo" style="left:0;top:0;width:1080px;height:760px;${cadre(p.ids[0], 1080, 760, 0.86)}"></div>
<div style="position:absolute;left:0;right:0;top:0;height:180px;background:linear-gradient(180deg,rgba(19,28,20,.55),rgba(19,28,20,0))"></div>
<img class="logo blanc" src="${logo}" style="left:56px;top:46px">
<div style="position:absolute;right:56px;top:640px;background:var(--rust);color:var(--paper);font:400 54px/1 'Bebas Neue';padding:16px 24px 8px;transform:rotate(-4deg)">− ${p.eco}</div>
<div style="position:absolute;left:56px;right:56px;top:812px">
  <div class="sur">${pub.sur}</div>
  <div class="titre" style="font-size:96px;margin-top:12px">${p.nom}</div>
  <div style="font:400 28px 'Public Sans';color:var(--gris);margin-top:10px">${p.detail} · viande bovine française</div>
  <div style="display:flex;align-items:flex-end;gap:22px;margin-top:26px"><span class="prix">${p.prix}</span><span class="avant">${p.avant}</span></div>
</div>${bande}`)
}

function poisson(pub) {
  const p = PROMOS[pub.promo]
  return page(`
<div style="position:absolute;inset:0;background:var(--forest)"></div>
<img class="logo blanc" src="${logo}" style="left:60px;top:50px">
<div class="sur" style="position:absolute;right:60px;top:70px;color:#e7b49f">Promo de janvier</div>
<div style="position:absolute;left:56px;top:140px;font:400 150px/.86 'Bebas Neue';color:var(--paper);letter-spacing:1px">Vendredi,<br><span style="color:#e7b49f">c'est poisson</span></div>
<div class="photo" style="left:60px;top:430px;width:960px;height:560px;${cadre(p.ids[0], 960, 560, 0.9)};outline:10px solid var(--paper)"></div>
<div style="position:absolute;right:40px;top:930px;display:flex;flex-direction:column;align-items:flex-end;gap:8px">
  <span class="prix" style="font-size:92px">${p.prix}</span>
  <span style="background:var(--paper);padding:8px 14px 4px"><span class="avant" style="font-size:40px">${p.avant}</span></span>
</div>
<div style="position:absolute;left:60px;top:1040px;width:560px">
  <div style="font:400 64px/.95 'Bebas Neue';color:var(--paper)">${p.nom}</div>
  <div style="font:400 26px 'Public Sans';color:rgba(251,250,246,.85);margin-top:10px">${p.detail} · à la poêle ou au four</div>
</div>
<div class="bande" style="background:var(--rust)">Du 1er au 31 janvier · dans la limite des stocks · <span style="color:var(--paper)">&nbsp;bontin.fr</span></div>`)
}

fs.mkdirSync(dossierVisuels, { recursive: true })
for (const pub of PUBLICATIONS) {
  const html = { mosaique, vedette, poisson }[pub.type](pub)
  const fichier = path.join(travail, pub.cle + '.html'), png = path.join(travail, pub.cle + '.png')
  fs.writeFileSync(fichier, html)
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
    '--force-device-scale-factor=1', '--force-color-profile=srgb', '--virtual-time-budget=12000',
    '--window-size=1080,1350', `--screenshot=${png}`, pathToFileURL(fichier).href], { stdio: 'ignore' })
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '88', png, '--out', path.join(dossierVisuels, pub.cle + '.jpg')], { stdio: 'ignore' })
  console.log('✓', pub.cle)
}

// 3. Programme texte, guide HTML, dossier du Bureau
const JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
const jourDe = (iso) => new Date(iso + 'T12:00:00')
const quand = (p) => { const d = jourDe(p.date); return `${JOURS[d.getDay()]} ${d.getDate()} janvier · ${p.heure}` }
const nomBureau = (p, i) => { const d = jourDe(p.date); return `${String(i + 1).padStart(2, '0')} - ${JOURS[d.getDay()].slice(0, 3)} ${d.getDate()} janv ${p.heure.replace(/ /g, '')} - ${p.titre.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’':,]/g, '').replace(/\s+/g, ' ')}.jpg` }

const programme = `BONTIN — KIT FACEBOOK / INSTAGRAM · JANVIER 2027 · SEMAINE 1
Guide avec boutons « Copier » : docs/janvier-2027/kit-janvier.html

AVANT LE 1ER JANVIER
☐ Admin → Prix à venir : programmer les nouveaux prix normaux au 01/01/2027 (voir le guide)
☐ Admin → Produits : saisir les 5 promos du flyer (pas les bâtonnets), du 01/01/2027 au 31/01/2027
☐ Instagram → lien du profil : remplacer bontin.fr/fetes par https://bontin.fr/promotions
☐ Programmer les 3 publications dans Meta Business Suite (Facebook + Instagram)
☐ Jeudi 24 décembre ou lundi 4 janvier : remettre la photo de couverture Facebook habituelle

${PUBLICATIONS.map((p, i) => `${'━'.repeat(30)}
${quand(p).toUpperCase()} — ${p.titre}
   visuel : ${nomBureau(p, i)}

— Texte Facebook —
${texteFacebook(p)}

— Texte Instagram —
${texteInstagram(p)}
`).join('\n')}`
fs.writeFileSync(path.join(kit, 'programme-janvier-semaine-1.txt'), programme)

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const blocs = PUBLICATIONS.map((p, i) => { const d = jourDe(p.date); return `
<div class="jour"><div class="d"><small>${JOURS[d.getDay()]}</small><b>${d.getDate()}</b><small>janv.</small></div><div class="c">
  <div class="titre">${String(i + 1).padStart(2, '0')} · ${esc(p.titre)}</div><div class="meta">${p.heure} · 1 photo</div>
  <a href="visuels/${p.cle}.jpg"><img src="visuels/${p.cle}.jpg" alt="" style="width:160px;border:1px solid #d6d1c2;display:block;margin:6px 0"></a>
  <div class="onglets"><button class="actif" data-cible="fb">Facebook</button><button data-cible="ig">Instagram</button></div>
  <div class="texte" data-type="fb">${esc(texteFacebook(p))}</div>
  <div class="texte" data-type="ig" hidden>${esc(texteInstagram(p))}</div>
</div></div>` }).join('')
const guide = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Kit janvier Bontin</title>
<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Public+Sans:wght@400;700&family=Roboto+Condensed:wght@700&display=swap" rel="stylesheet">
<style>
:root{--ink:#1b231a;--forest:#23422b;--stone:#e7e2d3;--paper:#fbfaf6;--rust:#a34428;--muted:#6b7264;--ligne:#d6d1c2}
*{box-sizing:border-box}body{margin:0;background:var(--stone);color:var(--ink);font:16px/1.55 'Public Sans',sans-serif}
header{background:var(--forest);color:var(--paper);padding:34px 20px}header .in,main{max-width:940px;margin:0 auto}
h1{font:400 60px/.9 'Bebas Neue';margin:6px 0 10px}.sur{font:700 13px 'Roboto Condensed';letter-spacing:5px;text-transform:uppercase;color:#e7b49f}
main{padding:10px 20px 60px}h2{font:400 38px/1 'Bebas Neue';margin:40px 0 12px}
table{width:100%;border-collapse:collapse;background:var(--paper);font-size:15px}th,td{border-bottom:1px solid var(--ligne);padding:8px 10px;text-align:left}
th{font:700 12px 'Roboto Condensed';text-transform:uppercase;color:var(--muted);background:#f3f0e6}td.n{text-align:right;white-space:nowrap}
.alerte td{background:#fbeee9}.attention{border-left:4px solid var(--rust);background:#fbeee9;padding:12px 16px;margin:14px 0}
.jour{display:grid;grid-template-columns:110px 1fr;gap:16px;background:var(--paper);border:1px solid var(--ligne);margin:12px 0}
.jour .d{background:var(--forest);color:var(--paper);text-align:center;padding:12px 6px}.jour .d small{display:block;font:700 11px 'Roboto Condensed';text-transform:uppercase}
.jour .d b{font:400 46px/1 'Bebas Neue'}.jour .c{padding:14px 16px 16px 0;min-width:0}.titre{font:700 16px 'Roboto Condensed';text-transform:uppercase}.meta{font-size:13px;color:var(--muted)}
.onglets{display:flex;gap:4px;margin-top:10px}.onglets button{border:1px solid var(--ligne);background:#f3f0e6;font:700 12px 'Roboto Condensed';text-transform:uppercase;padding:7px 12px;cursor:pointer}
.onglets button.actif{background:var(--forest);color:var(--paper)}.texte{position:relative;background:#fff;border:1px dashed #b9b4a4;padding:14px 16px;white-space:pre-wrap;font-size:15px}
.texte[hidden]{display:none}.copier{position:absolute;top:8px;right:8px;background:var(--ink);color:var(--paper);border:0;font:700 11px 'Roboto Condensed';text-transform:uppercase;padding:6px 10px;cursor:pointer}
@media (max-width:600px){.jour{grid-template-columns:80px 1fr}}
</style></head><body>
<header><div class="in"><div class="sur">Bontin · janvier 2027</div><h1>Kit janvier · semaine 1</h1>
<p style="margin:0;color:#d8d3c4">3 publications du lundi 4 au vendredi 8 janvier, pour la reprise et les promos du mois (la publication du 1er janvier est déjà prête).</p></div></header>
<main>
<h2>1. À régler sur le site avant le 1er janvier</h2>
<p>Le flyer fait foi (décision du 09/12/2026). Pour que le site affiche les mêmes prix que les publications, faites ces réglages. <b>Les nouveaux prix normaux</b> : à programmer dès maintenant dans <b>Admin → Prix à venir</b>, date <b>01/01/2027</b> (ils changeront tout seuls à minuit, les clients ne voient rien avant). <b>Les promos</b> : dans <b>Admin → Produits</b>. Pour chaque promo : bouton <b>Promo</b> de la ligne, case cochée, dates <b>du 01/01/2027 au 31/01/2027</b>. Tant que la date de début n'est pas arrivée, rien ne change pour les clients.</p>
<table>
<tr><th>Produit sur le site</th><th>Nouveau prix normal (Prix à venir, au 01/01)</th><th>Promo à saisir (Produits)</th></tr>
<tr><td><b>STEAKS HACHES BOUCHERE 15%mg</b></td><td>Conditionnement 12×125 g : 29,98 → <b>29,99 €</b> (le prix du produit est déjà 29,99 €)</td><td>Prix promo <b>28,49 €</b></td></tr>
<tr><td><b>COEUR DE FILET MERLU</b></td><td>Prix du produit et conditionnement 1 kg : 12,89 → <b>15,69 €</b> ; 500 g (drive) : 6,45 → <b>7,85 €</b></td><td>Prix promo <b>14,69 €</b></td></tr>
<tr><td><b>JAMBON A GRILLER</b></td><td>Poids : « 1 kg » → <b>« 6 x 150 g (900 g) »</b> ; prix 10,99 → <b>13,39 €</b></td><td>Prix promo <b>8,89 €</b></td></tr>
<tr><td><b>AIGUILLETTE DE POULET</b></td><td>Conditionnement 1,5 kg : 19,95 → <b>20,99 €</b></td><td><b>Taux 7,15 %</b> (pas un prix : le prix du produit est celui du 500 g, un prix promo donnerait un mauvais calcul) → 1,5 kg à 19,49 €</td></tr>
<tr><td><b>Nouveau : LOT 4 PANIERS POULET + 4 FEUILLETÉS ST JACQUES</b></td><td>« + Nouveau produit », catégorie Entrées et apéritifs, poids « 4x110 g + 4x110 g », prix <b>17,48 €</b>, photo <code>photo-lot-pour-le-site.jpg</code> (aussi sur le Bureau, « 00 - SITE »)</td><td>Prix promo <b>15,99 €</b>. Le produit est créé masqué : le passer en « Publié » le 1er janvier, le remasquer le 1er février</td></tr>
</table>
<p style="font-size:14px;color:var(--muted)">Les autres conditionnements suivent la même remise : steaks 2×125 g à 4,75 €, 4×125 g à 9,49 €, 8×125 g à 18,99 € ; merlu 500 g à 7,35 € ; aiguillettes 1 kg à 12,35 €, 400 g à 4,94 €, 600 g à 7,41 €. Le 1er janvier, ouvrez bontin.fr/promotions pour vérifier les 5 prix. Les bâtonnets glacés du flyer ne sont pas en promo (décision du 09/12/2026).</p>
<h2>2. Les publications</h2>
${blocs}
</main>
<script>
document.querySelectorAll('.texte').forEach(function(b){var c=document.createElement('button');c.className='copier';c.textContent='Copier';c.onclick=function(){var t=b.cloneNode(true);t.querySelector('.copier').remove();navigator.clipboard.writeText(t.textContent.trim()).then(function(){c.textContent='Copié ✓';setTimeout(function(){c.textContent='Copier'},1800)})};b.appendChild(c)})
document.querySelectorAll('.onglets').forEach(function(o){o.querySelectorAll('button').forEach(function(btn){btn.onclick=function(){o.querySelectorAll('button').forEach(function(x){x.classList.toggle('actif',x===btn)});o.parentNode.querySelectorAll('.texte').forEach(function(t){t.hidden=t.dataset.type!==btn.dataset.cible})}})})
</script></body></html>`
fs.writeFileSync(path.join(kit, 'kit-janvier.html'), guide)

fs.mkdirSync(bureau, { recursive: true })
for (const f of fs.readdirSync(bureau)) if (/^\d\d - .*\.jpg$/.test(f)) fs.rmSync(path.join(bureau, f))
PUBLICATIONS.forEach((p, i) => fs.copyFileSync(path.join(dossierVisuels, p.cle + '.jpg'), path.join(bureau, nomBureau(p, i))))
fs.copyFileSync(path.join(kit, 'programme-janvier-semaine-1.txt'), path.join(bureau, '00 - Programme semaine 1.txt'))
fs.copyFileSync(path.join(kit, 'photo-lot-pour-le-site.jpg'), path.join(bureau, 'SITE - Photo du lot paniers + feuilletes.jpg'))
console.log('✓ guide, programme et dossier du Bureau')
fs.rmSync(travail, { recursive: true, force: true })
